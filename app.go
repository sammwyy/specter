package main

import (
	"context"
	"fmt"
	"log"

	"specter/internal/core"
	"specter/internal/models"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// App struct
type App struct {
	ctx  context.Context
	core *core.SpecterCore
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{
		core: core.NewSpecterCore(),
	}
}

// startup is called when the app starts
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx

	// Initialize Specter core
	if err := a.core.Initialize(ctx); err != nil {
		log.Printf("Error initializing Specter core: %v", err)
	} else {
		log.Println("Specter core initialized successfully")
	}

	// Register callbacks for real-time events
	a.core.AddSessionCallback(func(session *models.ProxySession) {
		// Emit event to frontend when there's a new session or update
		runtime.EventsEmit(ctx, "proxy:session:update", session)
	})

	a.core.AddInterceptCallback(func(pending *models.PendingIntercept) {
		// Emit event to frontend when there's a new intercept
		runtime.EventsEmit(ctx, "proxy:intercept:pending", pending)
	})
}

// ============================================================================
// PROXY METHODS
// ============================================================================

// StartProxy starts the proxy server
func (a *App) StartProxy() error {
	err := a.core.StartProxy()
	if err == nil {
		runtime.EventsEmit(a.ctx, "proxy:status:changed", map[string]interface{}{
			"running": true,
		})
	}
	return err
}

// StopProxy stops the proxy server
func (a *App) StopProxy() error {
	err := a.core.StopProxy()
	if err == nil {
		runtime.EventsEmit(a.ctx, "proxy:status:changed", map[string]interface{}{
			"running": false,
		})
	}
	return err
}

// IsProxyRunning returns whether the proxy is running
func (a *App) IsProxyRunning() bool {
	return a.core.IsProxyRunning()
}

// GetProxyConfig returns the current proxy configuration
func (a *App) GetProxyConfig() *models.ProxyConfig {
	return a.core.GetProxyConfig()
}

// UpdateProxyConfig updates the proxy configuration
func (a *App) UpdateProxyConfig(config *models.ProxyConfig) error {
	err := a.core.UpdateProxyConfig(config)
	if err == nil {
		runtime.EventsEmit(a.ctx, "proxy:config:updated", config)
	}
	return err
}

// GetProxyStats returns proxy statistics
func (a *App) GetProxyStats() *models.ProxyStats {
	return a.core.GetProxyStats()
}

// SendRequest sends a custom HTTP request (for the Repeater)
func (a *App) SendRequest(reqData *models.RepeaterRequest) (*models.ProxySession, error) {
	return a.core.SendRequest(reqData)
}

// ============================================================================
// LOGGER METHODS
// ============================================================================

// IsLoggerActive returns whether the logger is active
func (a *App) IsLoggerActive() bool {
	return a.core.IsLoggerActive()
}

// SetLoggerActive enables/disables the logger
func (a *App) SetLoggerActive(active bool) {
	a.core.SetLoggerActive(active)
	runtime.EventsEmit(a.ctx, "logger:status:changed", map[string]interface{}{
		"active": active,
	})
}

// GetLoggerConfig returns the logger configuration
func (a *App) GetLoggerConfig() *models.LoggerConfig {
	return a.core.GetLoggerConfig()
}

// UpdateLoggerConfig updates the logger configuration
func (a *App) UpdateLoggerConfig(config *models.LoggerConfig) error {
	err := a.core.UpdateLoggerConfig(config)
	if err == nil {
		runtime.EventsEmit(a.ctx, "logger:config:updated", config)
	}
	return err
}

// GetProxySessions returns all captured sessions (history)
func (a *App) GetProxySessions() []*models.ProxySession {
	return a.core.GetProxySessions()
}

// GetProxySession returns a specific session by ID
func (a *App) GetProxySession(id string) (*models.ProxySession, error) {
	session, exists := a.core.GetProxySession(id)
	if !exists {
		return nil, fmt.Errorf("session not found")
	}
	return session, nil
}

// ClearProxySessions clears all sessions (clear history)
func (a *App) ClearProxySessions() {
	a.core.ClearProxySessions()
	runtime.EventsEmit(a.ctx, "logger:history:cleared", nil)
}

// ============================================================================
// INTERCEPTOR METHODS
// ============================================================================

// IsInterceptorActive returns whether the interceptor is active
func (a *App) IsInterceptorActive() bool {
	return a.core.IsInterceptorActive()
}

// SetInterceptorActive enables/disables the interceptor
func (a *App) SetInterceptorActive(active bool) error {
	err := a.core.SetInterceptorActive(active)
	if err == nil {
		runtime.EventsEmit(a.ctx, "interceptor:status:changed", map[string]interface{}{
			"active": active,
		})
	}
	return err
}

// GetInterceptFilters returns the current interceptor filters
func (a *App) GetInterceptFilters() models.InterceptFilters {
	return a.core.GetInterceptFilters()
}

// SetInterceptFilters sets the interceptor filters
func (a *App) SetInterceptFilters(filters models.InterceptFilters) error {
	err := a.core.SetInterceptFilters(filters)
	if err == nil {
		runtime.EventsEmit(a.ctx, "interceptor:filters:updated", filters)
	}
	return err
}

// GetPendingIntercepts returns all pending intercepts
func (a *App) GetPendingIntercepts() []*models.PendingIntercept {
	return a.core.GetPendingIntercepts()
}

// GetPendingIntercept returns a pending intercept by ID
func (a *App) GetPendingIntercept(id string) (*models.PendingIntercept, error) {
	pending, exists := a.core.GetPendingIntercept(id)
	if !exists {
		return nil, fmt.Errorf("pending intercept not found")
	}
	return pending, nil
}

// ForwardIntercept forwards an intercept (with or without modifications)
func (a *App) ForwardIntercept(interceptID string, modified map[string]interface{}) error {
	decision := &models.InterceptDecision{
		InterceptID: interceptID,
		Action:      models.ActionForward,
	}

	// If there are modifications, apply them
	if modified != nil {
		pending, exists := a.core.GetPendingIntercept(interceptID)
		if !exists {
			return fmt.Errorf("pending intercept not found")
		}

		if pending.Type == models.InterceptRequest && pending.Request != nil {
			modifiedReq := *pending.Request
			a.applyRequestModifications(&modifiedReq, modified)
			decision.ModifiedRequest = &modifiedReq
		} else if pending.Type == models.InterceptResponse && pending.Response != nil {
			modifiedResp := *pending.Response
			a.applyResponseModifications(&modifiedResp, modified)
			decision.ModifiedResponse = &modifiedResp
		}
	}

	return a.core.SubmitInterceptDecision(decision)
}

// DenyIntercept denies an intercept
func (a *App) DenyIntercept(interceptID string) error {
	decision := &models.InterceptDecision{
		InterceptID: interceptID,
		Action:      models.ActionDeny,
	}
	return a.core.SubmitInterceptDecision(decision)
}

// SpoofIntercept creates a spoofed response for a request intercept
func (a *App) SpoofIntercept(interceptID string, spoofedResponse map[string]interface{}) error {
	decision := &models.InterceptDecision{
		InterceptID: interceptID,
		Action:      models.ActionSpoof,
	}

	// Create spoofed response from map
	spoofed := &models.HTTPResponse{
		StatusCode: 200,
		StatusText: "OK",
		Headers:    make(map[string]string),
		Body:       "",
	}

	if statusCode, ok := spoofedResponse["status_code"].(float64); ok {
		spoofed.StatusCode = int(statusCode)
	}
	if statusText, ok := spoofedResponse["status_text"].(string); ok {
		spoofed.StatusText = statusText
	}
	if headers, ok := spoofedResponse["headers"].(map[string]interface{}); ok {
		for k, v := range headers {
			if str, ok := v.(string); ok {
				spoofed.Headers[k] = str
			}
		}
	}
	if body, ok := spoofedResponse["body"].(string); ok {
		spoofed.Body = body
	}

	decision.SpoofedResponse = spoofed
	return a.core.SubmitInterceptDecision(decision)
}

// ClearPendingIntercepts clears all pending intercepts
func (a *App) ClearPendingIntercepts() {
	a.core.ClearPendingIntercepts()
	runtime.EventsEmit(a.ctx, "interceptor:pendings:cleared", nil)
}

// ============================================================================
// AUXILIARY METHODS
// ============================================================================

// applyRequestModifications applies modifications to a request from a map
func (a *App) applyRequestModifications(req *models.HTTPRequest, modifications map[string]interface{}) {
	if method, ok := modifications["method"].(string); ok {
		req.Method = method
	}
	if url, ok := modifications["url"].(string); ok {
		req.URL = url
	}
	if headers, ok := modifications["headers"].(map[string]interface{}); ok {
		req.Headers = make(map[string]string)
		for k, v := range headers {
			if str, ok := v.(string); ok {
				req.Headers[k] = str
			}
		}
	}
	if body, ok := modifications["body"].(string); ok {
		req.Body = body
	}
}

// applyResponseModifications applies modifications to a response from a map
func (a *App) applyResponseModifications(resp *models.HTTPResponse, modifications map[string]interface{}) {
	if statusCode, ok := modifications["status_code"].(float64); ok {
		resp.StatusCode = int(statusCode)
	}
	if statusText, ok := modifications["status_text"].(string); ok {
		resp.StatusText = statusText
	}
	if headers, ok := modifications["headers"].(map[string]interface{}); ok {
		resp.Headers = make(map[string]string)
		for k, v := range headers {
			if str, ok := v.(string); ok {
				resp.Headers[k] = str
			}
		}
	}
	if body, ok := modifications["body"].(string); ok {
		resp.Body = body
	}
}
