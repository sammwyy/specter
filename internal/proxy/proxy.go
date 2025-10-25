package proxy

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

	"specter/internal/models"

	"github.com/elazarl/goproxy"
	"github.com/google/uuid"
)

// Proxy represents the HTTP proxy server with interception capabilities
type Proxy struct {
	config       *models.ProxyConfig
	server       *http.Server
	sessions     map[string]*models.ProxySession
	sessionsMu   sync.RWMutex
	callbacks    []func(*models.ProxySession)
	callbacksMu  sync.RWMutex
	interceptor  *Interceptor
	running      bool
	mu           sync.RWMutex
	startTime    time.Time
	loggerActive bool
	loggerMu     sync.RWMutex
}

// NewProxy creates a new proxy instance
func NewProxy(config *models.ProxyConfig) *Proxy {
	if config == nil {
		config = &models.ProxyConfig{
			Port:           8080,
			ListenAddress:  "127.0.0.1",
			EnableSSL:      true, // Enabled by default to intercept HTTPS
			MaxConnections: 1000,
			BufferSize:     4096,
			Timeout:        30,
		}
	}

	return &Proxy{
		config:       config,
		sessions:     make(map[string]*models.ProxySession),
		interceptor:  NewInterceptor(),
		loggerActive: true,
	}
}

// Start starts the proxy server
func (p *Proxy) Start(ctx context.Context) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	if p.running {
		return fmt.Errorf("proxy is already running")
	}

	// Configure proxy with goproxy
	proxy := goproxy.NewProxyHttpServer()
	proxy.Verbose = true // Enable verbose for debug

	// Configure HTTPS - always enabled to intercept HTTPS traffic
	fmt.Println("Setting up SSL certificates for HTTPS interception...")
	caCert, err := getOrCreateCACert()
	if err != nil {
		return fmt.Errorf("failed to setup SSL certificates: %w", err)
	}
	fmt.Printf("CA Certificate loaded successfully. Serial: %x\n", caCert.Certificate[0])

	// Configure goproxy with CA certificate for MITM
	goproxy.GoproxyCa = *caCert
	goproxy.OkConnect = &goproxy.ConnectAction{Action: goproxy.ConnectAccept, TLSConfig: goproxy.TLSConfigFromCA(caCert)}
	goproxy.MitmConnect = &goproxy.ConnectAction{Action: goproxy.ConnectMitm, TLSConfig: goproxy.TLSConfigFromCA(caCert)}
	goproxy.HTTPMitmConnect = &goproxy.ConnectAction{Action: goproxy.ConnectHTTPMitm, TLSConfig: goproxy.TLSConfigFromCA(caCert)}
	goproxy.RejectConnect = &goproxy.ConnectAction{Action: goproxy.ConnectReject, TLSConfig: goproxy.TLSConfigFromCA(caCert)}

	// Configure proxy to use MITM by default for all HTTPS connections
	proxy.OnRequest().HandleConnect(goproxy.AlwaysMitm)

	fmt.Println("SSL configuration completed. HTTPS interception enabled.")

	// Configure MITM for HTTPS - this should automatically intercept HTTPS connections

	// Intercept requests
	proxy.OnRequest().DoFunc(func(req *http.Request, ctx *goproxy.ProxyCtx) (*http.Request, *http.Response) {
		return p.handleRequest(req, ctx)
	})

	// Intercept responses
	proxy.OnResponse().DoFunc(func(resp *http.Response, ctx *goproxy.ProxyCtx) *http.Response {
		return p.handleResponse(resp, ctx)
	})

	// Create HTTP server
	p.server = &http.Server{
		Addr:         fmt.Sprintf("%s:%d", p.config.ListenAddress, p.config.Port),
		Handler:      proxy,
		ReadTimeout:  time.Duration(p.config.Timeout) * time.Second,
		WriteTimeout: time.Duration(p.config.Timeout) * time.Second,
	}

	p.running = true
	p.startTime = time.Now()

	// Start server in goroutine
	go func() {
		if err := p.server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			fmt.Printf("Proxy server error: %v\n", err)
		}
	}()

	return nil
}

// handleRequest processes an intercepted request
func (p *Proxy) handleRequest(req *http.Request, ctx *goproxy.ProxyCtx) (*http.Request, *http.Response) {
	sessionID := uuid.New().String()

	// Create request model
	parsedURL, _ := url.Parse(req.URL.String())
	protocol := "http"
	if req.TLS != nil {
		protocol = "https"
	}

	// Debug logging
	fmt.Printf("Intercepted %s request to %s (TLS: %v, URL: %s)\n", protocol, req.Host, req.TLS != nil, req.URL.String())

	httpReq := &models.HTTPRequest{
		ID:          sessionID,
		Method:      req.Method,
		URL:         req.URL.String(),
		Protocol:    protocol,
		Headers:     make(map[string]string),
		ClientIP:    req.RemoteAddr,
		UserAgent:   req.UserAgent(),
		ContentType: req.Header.Get("Content-Type"),
		Timestamp:   time.Now(),
		Host:        req.Host,
		Path:        parsedURL.Path,
	}

	// Copy headers
	for name, values := range req.Header {
		httpReq.Headers[name] = strings.Join(values, ", ")
	}

	// Read body if exists
	if req.Body != nil {
		bodyBytes, err := io.ReadAll(req.Body)
		if err == nil {
			httpReq.Body = string(bodyBytes)
			req.Body = io.NopCloser(bytes.NewReader(bodyBytes))
		}
	}

	// Create session
	session := &models.ProxySession{
		ID:        sessionID,
		Request:   *httpReq,
		StartTime: time.Now(),
		Status:    "pending",
	}

	// Save session if logger is active
	if p.IsLoggerActive() {
		p.sessionsMu.Lock()
		p.sessions[sessionID] = session
		p.sessionsMu.Unlock()
		p.notifyCallbacks(session)
	}

	// Check if it should be intercepted
	pending, shouldIntercept := p.interceptor.InterceptRequest(httpReq)
	if shouldIntercept {
		session.Status = "intercepted"
		p.updateSession(session)

		// Wait for frontend decision
		decision, err := p.interceptor.WaitForDecision(context.Background(), pending.ID, 5*time.Minute)
		if err != nil {
			// Timeout or error, deny by default
			return req, goproxy.NewResponse(req, goproxy.ContentTypeText, http.StatusGatewayTimeout, "Intercept timeout")
		}

		// Process decision
		switch decision.Action {
		case models.ActionDeny:
			session.Status = "denied"
			p.updateSession(session)
			return req, goproxy.NewResponse(req, goproxy.ContentTypeText, http.StatusForbidden, "Request denied by interceptor")

		case models.ActionSpoof:
			session.Status = "spoofed"
			p.updateSession(session)
			if decision.SpoofedResponse != nil {
				return req, p.createSpoofedResponse(req, decision.SpoofedResponse)
			}
			return req, goproxy.NewResponse(req, goproxy.ContentTypeText, http.StatusOK, "Spoofed response")

		case models.ActionForward:
			if decision.ModifiedRequest != nil {
				// Apply modifications
				req = p.applyRequestModifications(req, decision.ModifiedRequest)
			}
			session.Status = "forwarded"
			p.updateSession(session)
		}
	}

	// Save session ID context for the response
	ctx.UserData = sessionID

	return req, nil
}

// handleResponse processes an intercepted response
func (p *Proxy) handleResponse(resp *http.Response, ctx *goproxy.ProxyCtx) *http.Response {
	if resp == nil {
		return resp
	}

	// Get session ID from context
	sessionID, ok := ctx.UserData.(string)
	if !ok {
		return resp
	}

	// Find session
	p.sessionsMu.RLock()
	session, exists := p.sessions[sessionID]
	p.sessionsMu.RUnlock()

	if !exists {
		return resp
	}

	// Create response model
	httpResp := &models.HTTPResponse{
		ID:          uuid.New().String(),
		RequestID:   sessionID,
		StatusCode:  resp.StatusCode,
		StatusText:  resp.Status,
		Headers:     make(map[string]string),
		ContentType: resp.Header.Get("Content-Type"),
		Timestamp:   time.Now(),
	}

	// Copy headers
	for name, values := range resp.Header {
		httpResp.Headers[name] = strings.Join(values, ", ")
	}

	// Read body if exists
	if resp.Body != nil {
		bodyBytes, err := io.ReadAll(resp.Body)
		if err == nil {
			httpResp.Body = string(bodyBytes)
			httpResp.Size = int64(len(bodyBytes))
			resp.Body = io.NopCloser(bytes.NewReader(bodyBytes))
		}
	}

	// Check if response should be intercepted
	pending, shouldIntercept := p.interceptor.InterceptResponse(&session.Request, httpResp)
	if shouldIntercept {
		session.Status = "intercepted"
		p.updateSession(session)

		// Wait for decision
		decision, err := p.interceptor.WaitForDecision(context.Background(), pending.ID, 5*time.Minute)
		if err != nil {
			// Timeout, forward original
			session.Status = "timeout"
			p.updateSession(session)
			return resp
		}

		// Process decision
		switch decision.Action {
		case models.ActionDeny:
			session.Status = "denied"
			p.updateSession(session)
			return nil // Don't send response to client

		case models.ActionForward:
			if decision.ModifiedResponse != nil {
				// Apply modifications
				resp = p.applyResponseModifications(resp, decision.ModifiedResponse)
				httpResp = decision.ModifiedResponse
			}
			session.Status = "completed"
		}
	} else {
		session.Status = "completed"
	}

	// Update session
	now := time.Now()
	session.Response = httpResp
	session.EndTime = &now
	session.Duration = now.Sub(session.StartTime)
	p.updateSession(session)

	return resp
}

// applyRequestModifications applies modifications to a request
func (p *Proxy) applyRequestModifications(req *http.Request, modified *models.HTTPRequest) *http.Request {
	// Modify URL if changed
	if modified.URL != req.URL.String() {
		newURL, err := url.Parse(modified.URL)
		if err == nil {
			req.URL = newURL
		}
	}

	// Modify method
	req.Method = modified.Method

	// Modify headers
	for key := range req.Header {
		req.Header.Del(key)
	}
	for key, value := range modified.Headers {
		req.Header.Set(key, value)
	}

	// Modify body
	if modified.Body != "" {
		req.Body = io.NopCloser(strings.NewReader(modified.Body))
		req.ContentLength = int64(len(modified.Body))
	}

	return req
}

// applyResponseModifications applies modifications to a response
func (p *Proxy) applyResponseModifications(resp *http.Response, modified *models.HTTPResponse) *http.Response {
	// Modify status code
	resp.StatusCode = modified.StatusCode
	resp.Status = modified.StatusText

	// Modify headers
	for key := range resp.Header {
		resp.Header.Del(key)
	}
	for key, value := range modified.Headers {
		resp.Header.Set(key, value)
	}

	// Modify body
	if modified.Body != "" {
		resp.Body = io.NopCloser(strings.NewReader(modified.Body))
		resp.ContentLength = int64(len(modified.Body))
	}

	return resp
}

// createSpoofedResponse creates a spoofed response
func (p *Proxy) createSpoofedResponse(req *http.Request, spoofed *models.HTTPResponse) *http.Response {
	resp := &http.Response{
		StatusCode: spoofed.StatusCode,
		Status:     spoofed.StatusText,
		Proto:      "HTTP/1.1",
		ProtoMajor: 1,
		ProtoMinor: 1,
		Header:     make(http.Header),
		Body:       io.NopCloser(strings.NewReader(spoofed.Body)),
		Request:    req,
	}

	// Copy headers
	for key, value := range spoofed.Headers {
		resp.Header.Set(key, value)
	}

	resp.ContentLength = int64(len(spoofed.Body))

	return resp
}

// updateSession updates a session and notifies callbacks
func (p *Proxy) updateSession(session *models.ProxySession) {
	if !p.IsLoggerActive() {
		return
	}

	p.sessionsMu.Lock()
	p.sessions[session.ID] = session
	p.sessionsMu.Unlock()

	p.notifyCallbacks(session)
}

// Stop stops the proxy server
func (p *Proxy) Stop(ctx context.Context) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	if !p.running {
		return fmt.Errorf("proxy is not running")
	}

	p.running = false
	return p.server.Shutdown(ctx)
}

// IsRunning returns whether the proxy is running
func (p *Proxy) IsRunning() bool {
	p.mu.RLock()
	defer p.mu.RUnlock()
	return p.running
}

// GetUptime returns the proxy's uptime
func (p *Proxy) GetUptime() time.Duration {
	p.mu.RLock()
	defer p.mu.RUnlock()
	if !p.running {
		return 0
	}
	return time.Since(p.startTime)
}

// IsLoggerActive returns whether the logger is active
func (p *Proxy) IsLoggerActive() bool {
	p.loggerMu.RLock()
	defer p.loggerMu.RUnlock()
	return p.loggerActive
}

// SetLoggerActive enables/disables the logger
func (p *Proxy) SetLoggerActive(active bool) {
	p.loggerMu.Lock()
	defer p.loggerMu.Unlock()
	p.loggerActive = active
}

// GetSessions returns all captured sessions
func (p *Proxy) GetSessions() []*models.ProxySession {
	p.sessionsMu.RLock()
	defer p.sessionsMu.RUnlock()

	sessions := make([]*models.ProxySession, 0, len(p.sessions))
	for _, session := range p.sessions {
		sessions = append(sessions, session)
	}

	return sessions
}

// GetSession returns a specific session by ID
func (p *Proxy) GetSession(id string) (*models.ProxySession, bool) {
	p.sessionsMu.RLock()
	defer p.sessionsMu.RUnlock()

	session, exists := p.sessions[id]
	return session, exists
}

// ClearSessions clears all sessions
func (p *Proxy) ClearSessions() {
	p.sessionsMu.Lock()
	defer p.sessionsMu.Unlock()
	p.sessions = make(map[string]*models.ProxySession)
}

// AddCallback adds a callback that executes when a session is captured
func (p *Proxy) AddCallback(callback func(*models.ProxySession)) {
	p.callbacksMu.Lock()
	defer p.callbacksMu.Unlock()
	p.callbacks = append(p.callbacks, callback)
}

// notifyCallbacks notifies all registered callbacks
func (p *Proxy) notifyCallbacks(session *models.ProxySession) {
	p.callbacksMu.RLock()
	defer p.callbacksMu.RUnlock()

	for _, callback := range p.callbacks {
		go callback(session)
	}
}

// GetConfig returns the current proxy configuration
func (p *Proxy) GetConfig() *models.ProxyConfig {
	return p.config
}

// UpdateConfig updates the proxy configuration
func (p *Proxy) UpdateConfig(config *models.ProxyConfig) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	if p.running {
		return fmt.Errorf("cannot update config while proxy is running")
	}

	p.config = config
	return nil
}

// GetInterceptor returns the interceptor
func (p *Proxy) GetInterceptor() *Interceptor {
	return p.interceptor
}

// GetStats returns proxy statistics
func (p *Proxy) GetStats() *models.ProxyStats {
	p.sessionsMu.RLock()
	defer p.sessionsMu.RUnlock()

	totalSessions := len(p.sessions)
	var completedSessions, interceptedSessions, deniedSessions int
	var totalDuration time.Duration

	for _, session := range p.sessions {
		switch session.Status {
		case "completed":
			completedSessions++
			totalDuration += session.Duration
		case "intercepted":
			interceptedSessions++
		case "denied":
			deniedSessions++
		}
	}

	avgDuration := time.Duration(0)
	if completedSessions > 0 {
		avgDuration = totalDuration / time.Duration(completedSessions)
	}

	return &models.ProxyStats{
		TotalSessions:       totalSessions,
		CompletedSessions:   completedSessions,
		PendingSessions:     totalSessions - completedSessions - interceptedSessions - deniedSessions,
		InterceptedSessions: interceptedSessions,
		DeniedSessions:      deniedSessions,
		AverageDuration:     avgDuration,
		IsRunning:           p.IsRunning(),
		ProxyPort:           p.config.Port,
		ProxyAddress:        p.config.ListenAddress,
		Uptime:              p.GetUptime(),
	}
}

// SendRequest sends a custom HTTP request
func (p *Proxy) SendRequest(reqData *models.RepeaterRequest) (*models.ProxySession, error) {
	// Create HTTP client
	client := &http.Client{
		Timeout: time.Duration(p.config.Timeout) * time.Second,
	}

	// Parse URL
	parsedURL, err := url.Parse(reqData.URL)
	if err != nil {
		return nil, fmt.Errorf("invalid URL: %w", err)
	}

	// Create request
	var bodyReader io.Reader
	if reqData.Body != "" {
		bodyReader = strings.NewReader(reqData.Body)
	}

	req, err := http.NewRequest(reqData.Method, reqData.URL, bodyReader)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	// Add headers
	fmt.Printf("Adding headers: %+v\n", reqData.Headers)
	for key, value := range reqData.Headers {
		req.Header.Set(key, value)
	}

	// Add cookies
	fmt.Printf("Adding cookies: %+v\n", reqData.Cookies)
	for key, value := range reqData.Cookies {
		req.AddCookie(&http.Cookie{
			Name:  key,
			Value: value,
		})
	}

	// Register start timestamp
	startTime := time.Now()

	// Send request
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to send request: %w", err)
	}
	defer resp.Body.Close()

	// Read response body
	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	// Calculate duration
	duration := time.Since(startTime)

	// Create session
	sessionID := uuid.New().String()
	requestID := uuid.New().String()
	responseID := uuid.New().String()

	session := &models.ProxySession{
		ID:        sessionID,
		Status:    "completed",
		Duration:  duration,
		StartTime: startTime,
		EndTime:   &[]time.Time{time.Now()}[0],
		Request: models.HTTPRequest{
			ID:          requestID,
			Method:      reqData.Method,
			URL:         reqData.URL,
			Protocol:    parsedURL.Scheme,
			Host:        parsedURL.Host,
			Path:        parsedURL.Path,
			Headers:     reqData.Headers,
			Body:        reqData.Body,
			ContentType: req.Header.Get("Content-Type"),
			Timestamp:   startTime,
			ClientIP:    "127.0.0.1",
			UserAgent:   req.Header.Get("User-Agent"),
		},
		Response: &models.HTTPResponse{
			ID:          responseID,
			RequestID:   requestID,
			StatusCode:  resp.StatusCode,
			StatusText:  resp.Status,
			Headers:     make(map[string]string),
			Body:        string(respBody),
			ContentType: resp.Header.Get("Content-Type"),
			Size:        int64(len(respBody)),
			Timestamp:   time.Now(),
		},
	}

	// Copy response headers
	for key, values := range resp.Header {
		if len(values) > 0 {
			session.Response.Headers[key] = values[0]
		}
	}

	// Save session
	p.sessionsMu.Lock()
	p.sessions[sessionID] = session
	p.sessionsMu.Unlock()

	// Notify callbacks
	p.callbacksMu.RLock()
	for _, callback := range p.callbacks {
		go callback(session)
	}
	p.callbacksMu.RUnlock()

	return session, nil
}
