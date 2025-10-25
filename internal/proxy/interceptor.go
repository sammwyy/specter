package proxy

import (
	"context"
	"fmt"
	"regexp"
	"strings"
	"sync"
	"time"

	"specter/internal/models"

	"github.com/google/uuid"
)

// Interceptor handles the logic for intercepting requests/responses
type Interceptor struct {
	filters       models.InterceptFilters
	filtersMu     sync.RWMutex
	pendings      map[string]*models.PendingIntercept
	pendingsMu    sync.RWMutex
	decisions     chan *models.InterceptDecision
	onIntercept   []func(*models.PendingIntercept)
	onInterceptMu sync.RWMutex
	pathRegex     *regexp.Regexp
	pathRegexMu   sync.RWMutex
}

// NewInterceptor creates a new interceptor
func NewInterceptor() *Interceptor {
	return &Interceptor{
		filters: models.InterceptFilters{
			Enabled:   false,
			Bounds:    []models.InterceptType{models.InterceptRequest},
			Protocols: []string{"http", "https"},
			Contents:  []models.ContentType{},
			Hosts:     []string{},
			Methods:   []string{},
			PathMatch: "",
		},
		pendings:  make(map[string]*models.PendingIntercept),
		decisions: make(chan *models.InterceptDecision, 100),
	}
}

// SetFilters updates the interceptor filters
func (i *Interceptor) SetFilters(filters models.InterceptFilters) error {
	i.filtersMu.Lock()
	defer i.filtersMu.Unlock()

	i.filters = filters

	// Compile regex if exists
	if filters.PathMatch != "" {
		regex, err := regexp.Compile(filters.PathMatch)
		if err != nil {
			return fmt.Errorf("invalid path regex: %w", err)
		}
		i.pathRegexMu.Lock()
		i.pathRegex = regex
		i.pathRegexMu.Unlock()
	} else {
		i.pathRegexMu.Lock()
		i.pathRegex = nil
		i.pathRegexMu.Unlock()
	}

	return nil
}

// GetFilters returns the current filters
func (i *Interceptor) GetFilters() models.InterceptFilters {
	i.filtersMu.RLock()
	defer i.filtersMu.RUnlock()
	return i.filters
}

// ShouldIntercept determines if a request/response should be intercepted
func (i *Interceptor) ShouldIntercept(interceptType models.InterceptType, req *models.HTTPRequest, resp *models.HTTPResponse) bool {
	i.filtersMu.RLock()
	defer i.filtersMu.RUnlock()

	if !i.filters.Enabled {
		return false
	}

	// Check interception type
	validBound := false
	for _, bound := range i.filters.Bounds {
		if bound == interceptType {
			validBound = true
			break
		}
	}
	if !validBound {
		return false
	}

	// Check protocol
	if len(i.filters.Protocols) > 0 {
		validProtocol := false
		protocol := req.Protocol
		for _, p := range i.filters.Protocols {
			if p == protocol {
				validProtocol = true
				break
			}
		}
		if !validProtocol {
			return false
		}
	}

	// Check host
	if len(i.filters.Hosts) > 0 {
		validHost := false
		for _, host := range i.filters.Hosts {
			if strings.Contains(req.Host, host) {
				validHost = true
				break
			}
		}
		if !validHost {
			return false
		}
	}

	// Check method
	if len(i.filters.Methods) > 0 {
		validMethod := false
		for _, method := range i.filters.Methods {
			if method == req.Method {
				validMethod = true
				break
			}
		}
		if !validMethod {
			return false
		}
	}

	// Check path with regex
	i.pathRegexMu.RLock()
	regex := i.pathRegex
	i.pathRegexMu.RUnlock()

	if regex != nil && !regex.MatchString(req.Path) {
		return false
	}

	// Check content type
	if len(i.filters.Contents) > 0 {
		contentType := ""
		if interceptType == models.InterceptRequest {
			contentType = req.ContentType
		} else if resp != nil {
			contentType = resp.ContentType
		}

		validContent := false
		detectedType := i.detectContentType(contentType)

		for _, ct := range i.filters.Contents {
			if ct == detectedType {
				validContent = true
				break
			}
		}
		if !validContent {
			return false
		}
	}

	return true
}

// detectContentType detects the content type
func (i *Interceptor) detectContentType(contentType string) models.ContentType {
	contentType = strings.ToLower(contentType)

	if strings.Contains(contentType, "text/html") {
		return models.ContentHTML
	}
	if strings.Contains(contentType, "application/json") {
		return models.ContentJSON
	}
	if strings.Contains(contentType, "application/xml") || strings.Contains(contentType, "text/xml") {
		return models.ContentXML
	}
	if strings.Contains(contentType, "application/x-yaml") || strings.Contains(contentType, "text/yaml") {
		return models.ContentYML
	}
	if strings.Contains(contentType, "javascript") {
		return models.ContentJS
	}
	if strings.Contains(contentType, "text/css") {
		return models.ContentCSS
	}
	if strings.Contains(contentType, "image/") || strings.Contains(contentType, "video/") || strings.Contains(contentType, "audio/") {
		return models.ContentMedia
	}
	if strings.Contains(contentType, "application/x-www-form-urlencoded") || strings.Contains(contentType, "multipart/form-data") {
		return models.ContentXHR
	}

	return models.ContentOther
}

// InterceptRequest intercepts a request
func (i *Interceptor) InterceptRequest(req *models.HTTPRequest) (*models.PendingIntercept, bool) {
	if !i.ShouldIntercept(models.InterceptRequest, req, nil) {
		return nil, false
	}

	pending := &models.PendingIntercept{
		ID:        uuid.New().String(),
		SessionID: req.ID,
		Type:      models.InterceptRequest,
		Request:   req,
		Timestamp: time.Now(),
	}

	i.pendingsMu.Lock()
	i.pendings[pending.ID] = pending
	i.pendingsMu.Unlock()

	// Notify callbacks
	i.notifyIntercept(pending)

	return pending, true
}

// InterceptResponse intercepts a response
func (i *Interceptor) InterceptResponse(req *models.HTTPRequest, resp *models.HTTPResponse) (*models.PendingIntercept, bool) {
	if !i.ShouldIntercept(models.InterceptResponse, req, resp) {
		return nil, false
	}

	pending := &models.PendingIntercept{
		ID:        uuid.New().String(),
		SessionID: req.ID,
		Type:      models.InterceptResponse,
		Request:   req,
		Response:  resp,
		Timestamp: time.Now(),
	}

	i.pendingsMu.Lock()
	i.pendings[pending.ID] = pending
	i.pendingsMu.Unlock()

	// Notify callbacks
	i.notifyIntercept(pending)

	return pending, true
}

// GetPendings returns all pending intercepts
func (i *Interceptor) GetPendings() []*models.PendingIntercept {
	i.pendingsMu.RLock()
	defer i.pendingsMu.RUnlock()

	pendings := make([]*models.PendingIntercept, 0, len(i.pendings))
	for _, pending := range i.pendings {
		pendings = append(pendings, pending)
	}

	return pendings
}

// GetPending returns a pending intercept by ID
func (i *Interceptor) GetPending(id string) (*models.PendingIntercept, bool) {
	i.pendingsMu.RLock()
	defer i.pendingsMu.RUnlock()

	pending, exists := i.pendings[id]
	return pending, exists
}

// RemovePending removes a pending intercept
func (i *Interceptor) RemovePending(id string) {
	i.pendingsMu.Lock()
	defer i.pendingsMu.Unlock()
	delete(i.pendings, id)
}

// SubmitDecision submits a decision for an intercept
func (i *Interceptor) SubmitDecision(decision *models.InterceptDecision) error {
	// Check that intercept exists
	i.pendingsMu.RLock()
	_, exists := i.pendings[decision.InterceptID]
	i.pendingsMu.RUnlock()

	if !exists {
		return fmt.Errorf("intercept not found: %s", decision.InterceptID)
	}

	// Send decision to channel
	select {
	case i.decisions <- decision:
		return nil
	case <-time.After(5 * time.Second):
		return fmt.Errorf("timeout submitting decision")
	}
}

// WaitForDecision waits for a decision for an intercept
func (i *Interceptor) WaitForDecision(ctx context.Context, interceptID string, timeout time.Duration) (*models.InterceptDecision, error) {
	timeoutCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	for {
		select {
		case decision := <-i.decisions:
			if decision.InterceptID == interceptID {
				// Remove the pending
				i.RemovePending(interceptID)
				return decision, nil
			}
			// If not for this intercept, resend to channel
			i.decisions <- decision
		case <-timeoutCtx.Done():
			return nil, fmt.Errorf("timeout waiting for decision")
		}
	}
}

// AddInterceptCallback adds a callback to notify intercepts
func (i *Interceptor) AddInterceptCallback(callback func(*models.PendingIntercept)) {
	i.onInterceptMu.Lock()
	defer i.onInterceptMu.Unlock()
	i.onIntercept = append(i.onIntercept, callback)
}

// notifyIntercept notifies callbacks about a new intercept
func (i *Interceptor) notifyIntercept(pending *models.PendingIntercept) {
	i.onInterceptMu.RLock()
	defer i.onInterceptMu.RUnlock()

	for _, callback := range i.onIntercept {
		go callback(pending)
	}
}

// ClearPendings clears all pending intercepts
func (i *Interceptor) ClearPendings() {
	i.pendingsMu.Lock()
	defer i.pendingsMu.Unlock()
	i.pendings = make(map[string]*models.PendingIntercept)
}
