package core

import (
	"context"
	"fmt"
	"sync"

	"specter/internal/models"
	"specter/internal/proxy"
)

type SpecterCore struct {
	// Proxy HTTP
	proxy *proxy.Proxy

	// Event callbacks
	sessionCallbacks   []func(*models.ProxySession)
	interceptCallbacks []func(*models.PendingIntercept)
	callbacksMu        sync.RWMutex

	// General state
	ctx    context.Context
	config *SpecterConfig
}

// SpecterConfig general Specter configuration
type SpecterConfig struct {
	Proxy  *models.ProxyConfig  `json:"proxy"`
	Logger *models.LoggerConfig `json:"logger"`
}

// NewSpecterCore creates a new Specter core instance
func NewSpecterCore() *SpecterCore {
	config := &SpecterConfig{
		Proxy: &models.ProxyConfig{
			Port:           8080,
			ListenAddress:  "127.0.0.1",
			EnableSSL:      true, // Enabled by default to intercept HTTPS
			MaxConnections: 1000,
			BufferSize:     4096,
			Timeout:        30,
		},
		Logger: &models.LoggerConfig{
			Enabled:       true,
			MaxSessions:   10000,
			AutoClear:     false,
			ClearInterval: 60,
		},
	}

	core := &SpecterCore{
		sessionCallbacks:   make([]func(*models.ProxySession), 0),
		interceptCallbacks: make([]func(*models.PendingIntercept), 0),
		config:             config,
	}

	// Initialize proxy
	core.proxy = proxy.NewProxy(config.Proxy)
	core.proxy.AddCallback(core.handleSessionUpdate)
	core.proxy.GetInterceptor().AddInterceptCallback(core.handleInterceptUpdate)

	return core
}

// Initialize initializes the core with the application context
func (c *SpecterCore) Initialize(ctx context.Context) error {
	c.ctx = ctx
	return nil
}

// ============================================================================
// HTTP PROXY METHODS
// ============================================================================

// StartProxy starts the HTTP proxy server
func (c *SpecterCore) StartProxy() error {
	if c.proxy.IsRunning() {
		return fmt.Errorf("proxy is already running")
	}
	return c.proxy.Start(c.ctx)
}

// StopProxy stops the HTTP proxy server
func (c *SpecterCore) StopProxy() error {
	if !c.proxy.IsRunning() {
		return fmt.Errorf("proxy is not running")
	}
	return c.proxy.Stop(c.ctx)
}

// IsProxyRunning returns whether the proxy is running
func (c *SpecterCore) IsProxyRunning() bool {
	return c.proxy.IsRunning()
}

// GetProxyConfig returns the current proxy configuration
func (c *SpecterCore) GetProxyConfig() *models.ProxyConfig {
	return c.proxy.GetConfig()
}

// UpdateProxyConfig updates the proxy configuration
func (c *SpecterCore) UpdateProxyConfig(config *models.ProxyConfig) error {
	if c.proxy.IsRunning() {
		return fmt.Errorf("cannot update config while proxy is running")
	}
	c.config.Proxy = config
	return c.proxy.UpdateConfig(config)
}

// GetProxyStats returns proxy statistics
func (c *SpecterCore) GetProxyStats() *models.ProxyStats {
	return c.proxy.GetStats()
}

// ============================================================================
// LOGGER METHODS
// ============================================================================

// IsLoggerActive returns whether the logger is active
func (c *SpecterCore) IsLoggerActive() bool {
	return c.proxy.IsLoggerActive()
}

// SetLoggerActive enables/disables the logger
func (c *SpecterCore) SetLoggerActive(active bool) {
	c.proxy.SetLoggerActive(active)
	c.config.Logger.Enabled = active
}

// GetLoggerConfig returns the logger configuration
func (c *SpecterCore) GetLoggerConfig() *models.LoggerConfig {
	return c.config.Logger
}

// UpdateLoggerConfig updates the logger configuration
func (c *SpecterCore) UpdateLoggerConfig(config *models.LoggerConfig) error {
	c.config.Logger = config
	c.proxy.SetLoggerActive(config.Enabled)
	return nil
}

// GetProxySessions returns all captured sessions (history)
func (c *SpecterCore) GetProxySessions() []*models.ProxySession {
	return c.proxy.GetSessions()
}

// GetProxySession returns a specific session by ID
func (c *SpecterCore) GetProxySession(id string) (*models.ProxySession, bool) {
	return c.proxy.GetSession(id)
}

// ClearProxySessions clears all sessions (clear history)
func (c *SpecterCore) ClearProxySessions() {
	c.proxy.ClearSessions()
}

// AddSessionCallback adds a callback for session updates
func (c *SpecterCore) AddSessionCallback(callback func(*models.ProxySession)) {
	c.callbacksMu.Lock()
	defer c.callbacksMu.Unlock()
	c.sessionCallbacks = append(c.sessionCallbacks, callback)
}

// handleSessionUpdate handles proxy session updates
func (c *SpecterCore) handleSessionUpdate(session *models.ProxySession) {
	c.callbacksMu.RLock()
	defer c.callbacksMu.RUnlock()

	for _, callback := range c.sessionCallbacks {
		go callback(session)
	}
}

// ============================================================================
// INTERCEPTOR METHODS
// ============================================================================

// IsInterceptorActive returns whether the interceptor is active
func (c *SpecterCore) IsInterceptorActive() bool {
	filters := c.proxy.GetInterceptor().GetFilters()
	return filters.Enabled
}

// SetInterceptorActive enables/disables the interceptor
func (c *SpecterCore) SetInterceptorActive(active bool) error {
	filters := c.proxy.GetInterceptor().GetFilters()
	filters.Enabled = active
	return c.proxy.GetInterceptor().SetFilters(filters)
}

// GetInterceptFilters returns the current interceptor filters
func (c *SpecterCore) GetInterceptFilters() models.InterceptFilters {
	return c.proxy.GetInterceptor().GetFilters()
}

// SetInterceptFilters sets the interceptor filters
func (c *SpecterCore) SetInterceptFilters(filters models.InterceptFilters) error {
	return c.proxy.GetInterceptor().SetFilters(filters)
}

// GetPendingIntercepts returns all pending intercepts
func (c *SpecterCore) GetPendingIntercepts() []*models.PendingIntercept {
	return c.proxy.GetInterceptor().GetPendings()
}

// GetPendingIntercept returns a pending intercept by ID
func (c *SpecterCore) GetPendingIntercept(id string) (*models.PendingIntercept, bool) {
	return c.proxy.GetInterceptor().GetPending(id)
}

// SubmitInterceptDecision submits a decision for an intercept
func (c *SpecterCore) SubmitInterceptDecision(decision *models.InterceptDecision) error {
	return c.proxy.GetInterceptor().SubmitDecision(decision)
}

// ClearPendingIntercepts clears all pending intercepts
func (c *SpecterCore) ClearPendingIntercepts() {
	c.proxy.GetInterceptor().ClearPendings()
}

// AddInterceptCallback adds a callback for new intercepts
func (c *SpecterCore) AddInterceptCallback(callback func(*models.PendingIntercept)) {
	c.callbacksMu.Lock()
	defer c.callbacksMu.Unlock()
	c.interceptCallbacks = append(c.interceptCallbacks, callback)
}

// handleInterceptUpdate handles new intercepts
func (c *SpecterCore) handleInterceptUpdate(pending *models.PendingIntercept) {
	c.callbacksMu.RLock()
	defer c.callbacksMu.RUnlock()

	for _, callback := range c.interceptCallbacks {
		go callback(pending)
	}
}

// ============================================================================
// GENERAL CONFIGURATION METHODS
// ============================================================================

// GetConfig returns the current configuration
func (c *SpecterCore) GetConfig() *SpecterConfig {
	return c.config
}

// UpdateConfig updates the configuration
func (c *SpecterCore) UpdateConfig(config *SpecterConfig) error {
	c.config = config
	return nil
}

// SendRequest sends a custom HTTP request (for the Repeater)
func (c *SpecterCore) SendRequest(reqData *models.RepeaterRequest) (*models.ProxySession, error) {
	return c.proxy.SendRequest(reqData)
}
