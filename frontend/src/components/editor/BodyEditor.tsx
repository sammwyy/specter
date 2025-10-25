import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import KeyValueEditor from './KeyValueEditor';

interface BodyEditorProps {
    value: string;
    bodyType: 'text' | 'json' | 'xml' | 'form';
    onValueChange: (value: string) => void;
    onBodyTypeChange: (type: 'text' | 'json' | 'xml' | 'form') => void;
    className?: string;
}

export default function BodyEditor({
    value,
    bodyType,
    onValueChange,
    onBodyTypeChange,
    className = ''
}: BodyEditorProps) {
    const [formData, setFormData] = useState<Record<string, string>>({});

    // Parse form data when bodyType changes to form
    useEffect(() => {
        if (bodyType === 'form') {
            const parsed: Record<string, string> = {};
            if (value) {
                const pairs = value.split('&');
                pairs.forEach(pair => {
                    const [key, val] = pair.split('=');
                    if (key && val) {
                        parsed[decodeURIComponent(key)] = decodeURIComponent(val);
                    }
                });
            }
            setFormData(parsed);
        }
    }, [bodyType, value]);

    // Convert form data back to string
    const handleFormDataChange = (data: Record<string, string>) => {
        setFormData(data);
        const formString = Object.entries(data)
            .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(val)}`)
            .join('&');
        onValueChange(formString);
    };

    const getPlaceholder = () => {
        switch (bodyType) {
            case 'json':
                return '{\n  "key": "value"\n}';
            case 'xml':
                return '<root>\n  <item>value</item>\n</root>';
            case 'form':
                return 'key1=value1&key2=value2';
            default:
                return 'Enter request body...';
        }
    };

    return (
        <div className={`space-y-3 ${className}`}>
            <div className="flex items-center gap-2">
                <div className="text-xs text-muted-foreground">Body Type:</div>
                <Select value={bodyType} onValueChange={(value: 'text' | 'json' | 'xml' | 'form') => onBodyTypeChange(value)}>
                    <SelectTrigger className="w-32 h-6 text-xs">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="text">Text</SelectItem>
                        <SelectItem value="json">JSON</SelectItem>
                        <SelectItem value="xml">XML</SelectItem>
                        <SelectItem value="form">Form</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {bodyType === 'form' ? (
                <KeyValueEditor
                    data={formData}
                    onChange={handleFormDataChange}
                    placeholder={{ key: 'Parameter', value: 'Value' }}
                />
            ) : (
                <textarea
                    value={value}
                    onChange={(e) => onValueChange(e.target.value)}
                    className="w-full h-64 p-2 border border-border rounded-md bg-background text-foreground font-mono text-xs resize-none"
                    placeholder={getPlaceholder()}
                />
            )}
        </div>
    );
}
