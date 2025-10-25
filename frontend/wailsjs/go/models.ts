export namespace models {
	
	export class HTTPRequest {
	    id: string;
	    method: string;
	    url: string;
	    protocol: string;
	    headers: Record<string, string>;
	    body: string;
	    // Go type: time
	    timestamp: any;
	    client_ip: string;
	    user_agent: string;
	    content_type: string;
	    host: string;
	    path: string;
	
	    static createFrom(source: any = {}) {
	        return new HTTPRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.method = source["method"];
	        this.url = source["url"];
	        this.protocol = source["protocol"];
	        this.headers = source["headers"];
	        this.body = source["body"];
	        this.timestamp = this.convertValues(source["timestamp"], null);
	        this.client_ip = source["client_ip"];
	        this.user_agent = source["user_agent"];
	        this.content_type = source["content_type"];
	        this.host = source["host"];
	        this.path = source["path"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class HTTPResponse {
	    id: string;
	    request_id: string;
	    status_code: number;
	    status_text: string;
	    headers: Record<string, string>;
	    body: string;
	    // Go type: time
	    timestamp: any;
	    content_type: string;
	    size: number;
	
	    static createFrom(source: any = {}) {
	        return new HTTPResponse(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.request_id = source["request_id"];
	        this.status_code = source["status_code"];
	        this.status_text = source["status_text"];
	        this.headers = source["headers"];
	        this.body = source["body"];
	        this.timestamp = this.convertValues(source["timestamp"], null);
	        this.content_type = source["content_type"];
	        this.size = source["size"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class InterceptFilters {
	    enabled: boolean;
	    bounds: string[];
	    protocols: string[];
	    contents: string[];
	    hosts: string[];
	    methods: string[];
	    path_match: string;
	
	    static createFrom(source: any = {}) {
	        return new InterceptFilters(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.enabled = source["enabled"];
	        this.bounds = source["bounds"];
	        this.protocols = source["protocols"];
	        this.contents = source["contents"];
	        this.hosts = source["hosts"];
	        this.methods = source["methods"];
	        this.path_match = source["path_match"];
	    }
	}
	export class LoggerConfig {
	    enabled: boolean;
	    max_sessions: number;
	    auto_clear: boolean;
	    clear_interval: number;
	
	    static createFrom(source: any = {}) {
	        return new LoggerConfig(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.enabled = source["enabled"];
	        this.max_sessions = source["max_sessions"];
	        this.auto_clear = source["auto_clear"];
	        this.clear_interval = source["clear_interval"];
	    }
	}
	export class PendingIntercept {
	    id: string;
	    session_id: string;
	    type: string;
	    request?: HTTPRequest;
	    response?: HTTPResponse;
	    // Go type: time
	    timestamp: any;
	    auto_forwarded: boolean;
	
	    static createFrom(source: any = {}) {
	        return new PendingIntercept(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.session_id = source["session_id"];
	        this.type = source["type"];
	        this.request = this.convertValues(source["request"], HTTPRequest);
	        this.response = this.convertValues(source["response"], HTTPResponse);
	        this.timestamp = this.convertValues(source["timestamp"], null);
	        this.auto_forwarded = source["auto_forwarded"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ProxyConfig {
	    port: number;
	    listen_address: string;
	    enable_ssl: boolean;
	    cert_file: string;
	    key_file: string;
	    max_connections: number;
	    buffer_size: number;
	    timeout: number;
	
	    static createFrom(source: any = {}) {
	        return new ProxyConfig(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.port = source["port"];
	        this.listen_address = source["listen_address"];
	        this.enable_ssl = source["enable_ssl"];
	        this.cert_file = source["cert_file"];
	        this.key_file = source["key_file"];
	        this.max_connections = source["max_connections"];
	        this.buffer_size = source["buffer_size"];
	        this.timeout = source["timeout"];
	    }
	}
	export class ProxySession {
	    id: string;
	    request: HTTPRequest;
	    response?: HTTPResponse;
	    // Go type: time
	    start_time: any;
	    // Go type: time
	    end_time?: any;
	    duration: number;
	    status: string;
	
	    static createFrom(source: any = {}) {
	        return new ProxySession(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.request = this.convertValues(source["request"], HTTPRequest);
	        this.response = this.convertValues(source["response"], HTTPResponse);
	        this.start_time = this.convertValues(source["start_time"], null);
	        this.end_time = this.convertValues(source["end_time"], null);
	        this.duration = source["duration"];
	        this.status = source["status"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ProxyStats {
	    total_sessions: number;
	    completed_sessions: number;
	    pending_sessions: number;
	    intercepted_sessions: number;
	    denied_sessions: number;
	    average_duration: number;
	    is_running: boolean;
	    proxy_port: number;
	    proxy_address: string;
	    uptime: number;
	
	    static createFrom(source: any = {}) {
	        return new ProxyStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.total_sessions = source["total_sessions"];
	        this.completed_sessions = source["completed_sessions"];
	        this.pending_sessions = source["pending_sessions"];
	        this.intercepted_sessions = source["intercepted_sessions"];
	        this.denied_sessions = source["denied_sessions"];
	        this.average_duration = source["average_duration"];
	        this.is_running = source["is_running"];
	        this.proxy_port = source["proxy_port"];
	        this.proxy_address = source["proxy_address"];
	        this.uptime = source["uptime"];
	    }
	}
	export class RepeaterRequest {
	    url: string;
	    method: string;
	    headers: Record<string, string>;
	    body: string;
	    cookies: Record<string, string>;
	
	    static createFrom(source: any = {}) {
	        return new RepeaterRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.url = source["url"];
	        this.method = source["method"];
	        this.headers = source["headers"];
	        this.body = source["body"];
	        this.cookies = source["cookies"];
	    }
	}

}

