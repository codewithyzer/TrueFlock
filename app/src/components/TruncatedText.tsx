import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface TruncatedTextProps {
  text: string;
  maxLength?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function TruncatedText({ text, maxLength = 100, className = "", style = {} }: TruncatedTextProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  if (!text || text.length <= maxLength) {
    return <span className={className} style={style}>{text}</span>;
  }

  const truncatedText = text.slice(0, maxLength) + "...";
  
  return (
    <div className={className} style={style}>
      {isExpanded ? text : truncatedText}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          background: "none",
          border: "none",
          color: "var(--text-secondary)",
          fontSize: "inherit",
          cursor: "pointer",
          padding: "0 4px",
          textDecoration: "underline",
          textDecorationColor: "var(--text-secondary)",
          marginLeft: "4px"
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = "var(--text)";
          e.currentTarget.style.textDecorationColor = "var(--text)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = "var(--text-secondary)";
          e.currentTarget.style.textDecorationColor = "var(--text-secondary)";
        }}
      >
        {isExpanded ? (
          <>
            <ChevronUp size={12} style={{ verticalAlign: "-2px", marginRight: "2px" }} />
            Show less
          </>
        ) : (
          <>
            <ChevronDown size={12} style={{ verticalAlign: "-2px", marginRight: "2px" }} />
            Show more
          </>
        )}
      </button>
    </div>
  );
}
