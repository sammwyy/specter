import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface KeyValuePair {
    key: string;
    value: string;
}

interface KeyValueEditorProps {
    data: Record<string, string>;
    onChange: (data: Record<string, string>) => void;
    placeholder?: {
        key: string;
        value: string;
    };
    className?: string;
}

export default function KeyValueEditor({
    data,
    onChange,
    placeholder = { key: 'Key', value: 'Value' },
    className = ''
}: KeyValueEditorProps) {
    const [pairs, setPairs] = useState<KeyValuePair[]>([]);

    // Sync pairs with data prop, but avoid infinite loops
    useEffect(() => {
        const dataPairs = Object.entries(data).map(([key, value]) => ({ key, value }));
        // Only update if the data is actually different to avoid loops
        const currentPairsString = JSON.stringify(pairs.map(p => ({ key: p.key, value: p.value })));
        const dataPairsString = JSON.stringify(dataPairs);

        if (currentPairsString !== dataPairsString) {
            setPairs(dataPairs);
        }
    }, [data]);

    const updatePairs = (newPairs: KeyValuePair[]) => {
        setPairs(newPairs);
        const newData: Record<string, string> = {};
        newPairs.forEach(pair => {
            if (pair.key.trim() && pair.value.trim()) {
                newData[pair.key.trim()] = pair.value.trim();
            }
        });
        onChange(newData);
    };

    const addPair = () => {
        const newPairs = [...pairs, { key: '', value: '' }];
        setPairs(newPairs);
        // Don't call onChange immediately for empty pairs
    };

    const removePair = (index: number) => {
        const newPairs = pairs.filter((_, i) => i !== index);
        updatePairs(newPairs);
    };

    const updatePair = (index: number, field: 'key' | 'value', value: string) => {
        const newPairs = pairs.map((pair, i) =>
            i === index ? { ...pair, [field]: value } : pair
        );
        setPairs(newPairs);

        // Only call onChange if both key and value are not empty
        const updatedPair = newPairs[index];
        if (updatedPair.key.trim() && updatedPair.value.trim()) {
            const newData: Record<string, string> = {};
            newPairs.forEach(pair => {
                if (pair.key.trim() && pair.value.trim()) {
                    newData[pair.key.trim()] = pair.value.trim();
                }
            });
            onChange(newData);
        }
    };

    return (
        <div className={`space-y-2 ${className}`}>
            {pairs.map((pair, index) => (
                <div key={index} className="flex items-center gap-2">
                    <Input
                        placeholder={placeholder.key}
                        value={pair.key}
                        onChange={(e) => updatePair(index, 'key', e.target.value)}
                        className="flex-1 h-8 text-xs"
                    />
                    <Input
                        placeholder={placeholder.value}
                        value={pair.value}
                        onChange={(e) => updatePair(index, 'value', e.target.value)}
                        className="flex-1 h-8 text-xs"
                    />
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removePair(index)}
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                        −
                    </Button>
                </div>
            ))}
            <Button
                variant="outline"
                size="sm"
                onClick={addPair}
                className="h-8 text-xs text-green-500 hover:text-green-700 hover:bg-green-50"
            >
                + Add {placeholder.key}
            </Button>
        </div>
    );
}
