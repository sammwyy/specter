package models

import (
	"time"
)

// HTTPRequest represents a captured HTTP request
type HTTPRequest struct {
	ID          string            `json:"id"`
	Method      string            `json:"method"`
	URL         string            `json:"url"`
	Protocol    string            `json:"protocol"` // http, https
	Headers     map[string]string `json:"headers"`
	Body        string            `json:"body"`
	Timestamp   time.Time         `json:"timestamp"`
	ClientIP    string            `json:"client_ip"`
	UserAgent   string            `json:"user_agent"`
	ContentType string            `json:"content_type"`
	Host        string            `json:"host"`
	Path        string            `json:"path"`
}

// HTTPResponse represents a captured HTTP response
type HTTPResponse struct {
	ID          string            `json:"id"`
	RequestID   string            `json:"request_id"`
	StatusCode  int               `json:"status_code"`
	StatusText  string            `json:"status_text"`
	Headers     map[string]string `json:"headers"`
	Body        string            `json:"body"`
	Timestamp   time.Time         `json:"timestamp"`
	ContentType string            `json:"content_type"`
	Size        int64             `json:"size"`
}

// ProxySession represents a complete proxy session (request + response)
type ProxySession struct {
	ID        string        `json:"id"`
	Request   HTTPRequest   `json:"request"`
	Response  *HTTPResponse `json:"response,omitempty"`
	StartTime time.Time     `json:"start_time"`
	EndTime   *time.Time    `json:"end_time,omitempty"`
	Duration  time.Duration `json:"duration"`
	Status    string        `json:"status"` // completed, pending, intercepted, denied
}

// InterceptType defines the type of interception
type InterceptType string

const (
	InterceptRequest  InterceptType = "request"
	InterceptResponse InterceptType = "response"
)

// PendingIntercept represents an intercepted request/response pending action
type PendingIntercept struct {
	ID            string        `json:"id"`
	SessionID     string        `json:"session_id"`
	Type          InterceptType `json:"type"` // request, response
	Request       *HTTPRequest  `json:"request,omitempty"`
	Response      *HTTPResponse `json:"response,omitempty"`
	Timestamp     time.Time     `json:"timestamp"`
	AutoForwarded bool          `json:"auto_forwarded"` // Si se auto-forwarded por filtros
}

// InterceptAction represents the action to take on an intercept
type InterceptAction string

const (
	ActionForward InterceptAction = "forward"
	ActionDeny    InterceptAction = "deny"
	ActionSpoof   InterceptAction = "spoof"
)

// InterceptDecision represents the decision made on an intercept
type InterceptDecision struct {
	InterceptID      string                 `json:"intercept_id"`
	Action           InterceptAction        `json:"action"`
	ModifiedRequest  *HTTPRequest           `json:"modified_request,omitempty"`
	ModifiedResponse *HTTPResponse          `json:"modified_response,omitempty"`
	SpoofedResponse  *HTTPResponse          `json:"spoofed_response,omitempty"`
	Metadata         map[string]interface{} `json:"metadata,omitempty"`
}

// ContentType defines content types for filters
type ContentType string

const (
	ContentHTML  ContentType = "html"
	ContentXHR   ContentType = "xhr"
	ContentJSON  ContentType = "json"
	ContentXML   ContentType = "xml"
	ContentYML   ContentType = "yml"
	ContentMedia ContentType = "media"
	ContentJS    ContentType = "js"
	ContentCSS   ContentType = "css"
	ContentOther ContentType = "other"
)

// InterceptFilters defines filters for the interceptor
type InterceptFilters struct {
	Enabled   bool            `json:"enabled"`
	Bounds    []InterceptType `json:"bounds"`     // request, response
	Protocols []string        `json:"protocols"`  // http, https
	Contents  []ContentType   `json:"contents"`   // html, xhr, json, etc
	Hosts     []string        `json:"hosts"`      // list of hosts to intercept
	Methods   []string        `json:"methods"`    // GET, POST, etc
	PathMatch string          `json:"path_match"` // regex pattern for path matching
}

// ProxyConfig proxy configuration
type ProxyConfig struct {
	Port           int    `json:"port"`
	ListenAddress  string `json:"listen_address"`
	EnableSSL      bool   `json:"enable_ssl"`
	CertFile       string `json:"cert_file"`
	KeyFile        string `json:"key_file"`
	MaxConnections int    `json:"max_connections"`
	BufferSize     int    `json:"buffer_size"`
	Timeout        int    `json:"timeout"` // seconds
}

// ProxyStats proxy statistics
type ProxyStats struct {
	TotalSessions       int           `json:"total_sessions"`
	CompletedSessions   int           `json:"completed_sessions"`
	PendingSessions     int           `json:"pending_sessions"`
	InterceptedSessions int           `json:"intercepted_sessions"`
	DeniedSessions      int           `json:"denied_sessions"`
	AverageDuration     time.Duration `json:"average_duration"`
	IsRunning           bool          `json:"is_running"`
	ProxyPort           int           `json:"proxy_port"`
	ProxyAddress        string        `json:"proxy_address"`
	Uptime              time.Duration `json:"uptime"`
}

// LoggerConfig logger configuration
type LoggerConfig struct {
	Enabled       bool `json:"enabled"`
	MaxSessions   int  `json:"max_sessions"`   // session limit in memory
	AutoClear     bool `json:"auto_clear"`     // auto-clear old sessions
	ClearInterval int  `json:"clear_interval"` // minutes
}

// RepeaterRequest represents an HTTP request for the repeater
type RepeaterRequest struct {
	URL     string            `json:"url"`
	Method  string            `json:"method"`
	Headers map[string]string `json:"headers"`
	Body    string            `json:"body"`
	Cookies map[string]string `json:"cookies"`
}
