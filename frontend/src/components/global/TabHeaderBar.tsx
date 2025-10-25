interface TabHeaderBarProps {
    title: string;
    children: React.ReactNode;
}

export default function TabHeaderBar({ title, children }: TabHeaderBarProps) {
    return (
        <div className="h-12 px-2 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="text-sm font-medium">{title}</div>
                {children}
            </div>
        </div>
    );
}
