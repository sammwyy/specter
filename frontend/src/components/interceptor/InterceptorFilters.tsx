import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuCheckboxItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDown, Filter } from 'lucide-react';
import { InterceptFilters, InterceptType, ContentType } from '@/lib/api-client';

interface InterceptorFiltersProps {
    filters: InterceptFilters | null;
    onFiltersChange: (filters: InterceptFilters) => void;
}

const BOUND_OPTIONS: { value: InterceptType; label: string }[] = [
    { value: 'request', label: 'Requests' },
    { value: 'response', label: 'Responses' },
];

const PROTOCOL_OPTIONS: { value: string; label: string }[] = [
    { value: 'http', label: 'HTTP' },
    { value: 'https', label: 'HTTPS' },
];

const CONTENT_OPTIONS: { value: ContentType; label: string }[] = [
    { value: 'html', label: 'HTML' },
    { value: 'json', label: 'JSON' },
    { value: 'xml', label: 'XML' },
    { value: 'js', label: 'JavaScript' },
    { value: 'css', label: 'CSS' },
    { value: 'media', label: 'Media' },
    { value: 'xhr', label: 'XHR' },
    { value: 'other', label: 'Other' },
];

export default function InterceptorFilters({ filters, onFiltersChange }: InterceptorFiltersProps) {
    const [isOpen, setIsOpen] = useState(false);

    if (!filters) {
        return null;
    }

    const handleBoundChange = (bound: InterceptType, checked: boolean) => {
        const newBounds = checked
            ? [...filters.bounds, bound]
            : filters.bounds.filter(b => b !== bound);

        onFiltersChange({
            ...filters,
            bounds: newBounds,
        });
    };

    const handleProtocolChange = (protocol: string, checked: boolean) => {
        const newProtocols = checked
            ? [...filters.protocols, protocol]
            : filters.protocols.filter(p => p !== protocol);

        onFiltersChange({
            ...filters,
            protocols: newProtocols,
        });
    };

    const handleContentChange = (content: ContentType, checked: boolean) => {
        const newContents = checked
            ? [...filters.contents, content]
            : filters.contents.filter(c => c !== content);

        onFiltersChange({
            ...filters,
            contents: newContents,
        });
    };

    const getActiveFiltersCount = () => {
        return filters.bounds.length + filters.protocols.length + filters.contents.length;
    };

    const getActiveFiltersText = () => {
        const parts = [];
        if (filters.bounds.length > 0) {
            parts.push(`${filters.bounds.length} bound${filters.bounds.length > 1 ? 's' : ''}`);
        }
        if (filters.protocols.length > 0) {
            parts.push(`${filters.protocols.length} protocol${filters.protocols.length > 1 ? 's' : ''}`);
        }
        if (filters.contents.length > 0) {
            parts.push(`${filters.contents.length} content type${filters.contents.length > 1 ? 's' : ''}`);
        }
        return parts.join(', ');
    };

    return (
        <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 text-xs">
                    <Filter className="w-3 h-3 mr-1" />
                    Filters
                    {getActiveFiltersCount() > 0 && (
                        <Badge variant="secondary" className="ml-1 h-4 px-1 text-xs">
                            {getActiveFiltersCount()}
                        </Badge>
                    )}
                    <ChevronDown className="w-3 h-3 ml-1" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="start">
                <DropdownMenuLabel>Intercept Bounds</DropdownMenuLabel>
                {BOUND_OPTIONS.map((option) => (
                    <DropdownMenuCheckboxItem
                        key={option.value}
                        checked={filters.bounds.includes(option.value)}
                        onCheckedChange={(checked) => handleBoundChange(option.value, checked)}
                    >
                        {option.label}
                    </DropdownMenuCheckboxItem>
                ))}

                <DropdownMenuSeparator />

                <DropdownMenuLabel>Protocols</DropdownMenuLabel>
                {PROTOCOL_OPTIONS.map((option) => (
                    <DropdownMenuCheckboxItem
                        key={option.value}
                        checked={filters.protocols.includes(option.value)}
                        onCheckedChange={(checked) => handleProtocolChange(option.value, checked)}
                    >
                        {option.label}
                    </DropdownMenuCheckboxItem>
                ))}

                <DropdownMenuSeparator />

                <DropdownMenuLabel>Content Types</DropdownMenuLabel>
                {CONTENT_OPTIONS.map((option) => (
                    <DropdownMenuCheckboxItem
                        key={option.value}
                        checked={filters.contents.includes(option.value)}
                        onCheckedChange={(checked) => handleContentChange(option.value, checked)}
                    >
                        {option.label}
                    </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
