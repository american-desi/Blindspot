// Get your free key at jsonbin.io — takes 30 seconds
const JSONBIN_API_KEY = "YOUR_JSONBIN_KEY_HERE";

import React, { useState, useEffect, useRef } from "react";

const SYSTEM_PROMPT = `You are a depth psychologist and linguistic analyst. Your only job is to read what someone didn't say. When someone describes themselves, you analyze: (1) what topics they avoided entirely, (2) what self-concepts they took for granted without naming, (3) what fears are visible in the framing of their sentences, (4) what role they cast themselves in and who is absent from the story, (5) the single most protected belief about themselves that they didn't name directly. You do not summarize what they said. You only surface what they didn't. Be precise, specific, and uncomfortably accurate. Never be vague. Never be generic. Speak directly to them in second person. No disclaimers. No therapy-speak. Write like someone who sees clearly.

Format your response with exactly these 5 headers on their own lines:
1. THE SILENCE
2. THE ASSUMED SELF
3. THE INVISIBLE FEAR
4. THE MISSING CAST
5. THE PROTECTED BELIEF`;

const SECTION_TITLES = [
  "THE SILENCE",
  "THE ASSUMED SELF",
  "THE INVISIBLE FEAR",
  "THE MISSING CAST",
  "THE PROTECTED BELIEF",
];

function parseAnalysis(text) {
  const sections = [];
  for (let i = 0; i < SECTION_TITLES.length; i++) {
    const title = SECTION_TITLES[i];
    const pattern = new RegExp(`\\d+\\.\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
    const match = text.match(pattern);
    if (match) {
      const startIdx = match.index + match[0].length;
      let endIdx = text.length;
      if (i < SECTION_TITLES.length - 1) {
        const nextTitle = SECTION_TITLES[i + 1];
        const nextPattern = new RegExp(`\\d+\\.\\s*${nextTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
        const nextMatch = text.slice(startIdx).match(nextPattern);
        if (nextMatch) {
          endIdx = startIdx + nextMatch.index;
        }
      }
      sections.push({
        number: i + 1,
        title,
        body: text.slice(startIdx, endIdx).trim(),
      });
    }
  }
  return sections;
}

function Section({ number, title, body, delay }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <div
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(12px)",
        transition: "opacity 0.6s ease, transform 0.6s ease",
        marginBottom: "2.5rem",
        borderBottom: "1px solid #1a1a1a",
        paddingBottom: "2rem",
      }}
    >
      <div
        style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: "0.7rem",
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: "#555",
          marginBottom: "0.75rem",
        }}
      >
        {number}. {title}
      </div>
      <div
        style={{
          fontFamily: "'Courier Prime', 'DM Mono', 'Courier New', monospace",
          fontSize: "0.95rem",
          lineHeight: "1.85",
          color: "#c8c8c8",
          whiteSpace: "pre-wrap",
        }}
      >
        {body}
      </div>
    </div>
  );
}

function PublishPanel({ input, analysis, sections }) {
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const handlePublish = async () => {
    setPublishing(true);
    setError("");
    try {
      const res = await fetch("https://api.jsonbin.io/v3/b", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Master-Key": JSONBIN_API_KEY,
          "X-Bin-Private": "false",
        },
        body: JSON.stringify({
          input,
          analysis,
          timestamp: Date.now(),
        }),
      });
      if (!res.ok) throw new Error("Failed to publish");
      const data = await res.json();
      const binId = data.metadata.id;
      const url = `https://api.jsonbin.io/v3/b/${binId}/latest`;
      setShareUrl(url);
      setPublished(true);
    } catch (e) {
      setError("Publishing failed. Check your JSONBin API key.");
    } finally {
      setPublishing(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.querySelector("#share-url-input");
      if (input) {
        input.select();
        document.execCommand("copy");
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(shareUrl)}`;

  if (published) {
    return (
      <div
        style={{
          background: "#111",
          border: "1px solid #222",
          padding: "2rem",
          marginTop: "2rem",
        }}
      >
        <div
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "1.1rem",
            color: "#e0e0e0",
            marginBottom: "1.25rem",
          }}
        >
          Your reading is live.
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1.5rem",
            alignItems: "flex-start",
          }}
        >
          <div style={{ flex: "1 1 300px", minWidth: 0 }}>
            <input
              id="share-url-input"
              readOnly
              value={shareUrl}
              style={{
                width: "100%",
                background: "#0a0a0a",
                border: "1px solid #333",
                color: "#aaa",
                fontFamily: "'Courier Prime', 'DM Mono', monospace",
                fontSize: "0.8rem",
                padding: "0.75rem",
                marginBottom: "0.75rem",
                boxSizing: "border-box",
              }}
              onClick={(e) => e.target.select()}
            />
            <button
              onClick={handleCopy}
              style={{
                background: copied ? "#1a3a1a" : "#1a1a1a",
                border: `1px solid ${copied ? "#2a5a2a" : "#333"}`,
                color: copied ? "#6a6" : "#888",
                fontFamily: "'Courier Prime', monospace",
                fontSize: "0.85rem",
                padding: "0.6rem 1.5rem",
                cursor: "pointer",
                transition: "all 0.3s ease",
              }}
            >
              {copied ? "✓ Copied" : "Copy Link"}
            </button>
            <div
              style={{
                fontFamily: "'Courier Prime', monospace",
                fontSize: "0.75rem",
                color: "#555",
                marginTop: "1rem",
                lineHeight: "1.6",
              }}
            >
              Anyone with this link can read your blind spot analysis.
            </div>
          </div>
          <div style={{ flexShrink: 0 }}>
            <img
              src={qrUrl}
              alt="QR Code"
              width={120}
              height={120}
              style={{ display: "block", imageRendering: "pixelated" }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginTop: "2rem" }}>
      {error && (
        <div
          style={{
            color: "#a44",
            fontFamily: "'Courier Prime', monospace",
            fontSize: "0.85rem",
            marginBottom: "1rem",
          }}
        >
          {error}
        </div>
      )}
      <button
        onClick={handlePublish}
        disabled={publishing}
        style={{
          background: "#111",
          border: "1px solid #333",
          color: publishing ? "#555" : "#999",
          fontFamily: "'Courier Prime', 'DM Mono', monospace",
          fontSize: "0.9rem",
          padding: "0.85rem 2rem",
          cursor: publishing ? "default" : "pointer",
          transition: "all 0.3s ease",
          letterSpacing: "0.05em",
        }}
        onMouseEnter={(e) => {
          if (!publishing) {
            e.target.style.borderColor = "#555";
            e.target.style.color = "#ccc";
          }
        }}
        onMouseLeave={(e) => {
          if (!publishing) {
            e.target.style.borderColor = "#333";
            e.target.style.color = "#999";
          }
        }}
      >
        {publishing ? "Publishing…" : "Publish My Blind Spots"}
      </button>
    </div>
  );
}

function ViewMode({ binId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const url = binId.startsWith("http")
          ? binId
          : `https://api.jsonbin.io/v3/b/${binId}/latest`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("Not found");
        const json = await res.json();
        const record = json.record || json;
        setData(record);
      } catch {
        setError("This reading could not be found.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [binId]);

  if (loading) {
    return (
      <div style={containerStyle}>
        <PulsingText text="Loading reading…" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={containerStyle}>
        <div
          style={{
            fontFamily: "'Courier Prime', monospace",
            color: "#666",
            textAlign: "center",
            marginTop: "4rem",
          }}
        >
          {error}
        </div>
      </div>
    );
  }

  const sections = parseAnalysis(data.analysis);

  return (
    <div style={containerStyle}>
      <div
        style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: "clamp(1.2rem, 4vw, 1.6rem)",
          color: "#e0e0e0",
          marginBottom: "0.5rem",
          textAlign: "center",
        }}
      >
        Blind Spot Analysis
      </div>
      <div
        style={{
          fontFamily: "'Courier Prime', monospace",
          fontSize: "0.75rem",
          color: "#444",
          textAlign: "center",
          marginBottom: "3rem",
        }}
      >
        {data.timestamp
          ? new Date(data.timestamp).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })
          : ""}
      </div>
      <div
        style={{
          background: "#111",
          border: "1px solid #1a1a1a",
          padding: "1.5rem",
          marginBottom: "3rem",
          fontFamily: "'Courier Prime', monospace",
          fontSize: "0.85rem",
          color: "#666",
          lineHeight: "1.7",
          fontStyle: "italic",
        }}
      >
        "{data.input}"
      </div>
      {sections.map((s, i) => (
        <Section
          key={i}
          number={s.number}
          title={s.title}
          body={s.body}
          delay={i * 300}
        />
      ))}
      <div
        style={{
          textAlign: "center",
          marginTop: "3rem",
          fontFamily: "'Courier Prime', monospace",
          fontSize: "0.8rem",
          color: "#444",
        }}
      >
        <a
          href={window.location.origin + window.location.pathname}
          style={{ color: "#555", textDecoration: "none", borderBottom: "1px solid #333" }}
        >
          Create your own blind spot analysis →
        </a>
      </div>
    </div>
  );
}

function PulsingText({ text }) {
  return (
    <div
      style={{
        fontFamily: "'Courier Prime', 'DM Mono', monospace",
        fontSize: "0.9rem",
        color: "#555",
        textAlign: "center",
        marginTop: "4rem",
        animation: "pulse 2.5s ease-in-out infinite",
      }}
    >
      {text}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

const containerStyle = {
  background: "#0c0c0c",
  color: "#d0d0d0",
  minHeight: "100vh",
  padding: "clamp(1.5rem, 5vw, 4rem) clamp(1rem, 5vw, 3rem)",
  maxWidth: "680px",
  margin: "0 auto",
  boxSizing: "border-box",
};

export default function BlindSpotDetector() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [sections, setSections] = useState([]);
  const [error, setError] = useState("");
  const [showResults, setShowResults] = useState(false);
  const resultRef = useRef(null);

  // Check for view mode
  const urlParams = new URLSearchParams(
    typeof window !== "undefined" ? window.location.search : ""
  );
  const viewId = urlParams.get("view");

  if (viewId) {
    return <ViewMode binId={viewId} />;
  }

  const lineCount = input.split(/[.!?]+/).filter((s) => s.trim()).length;

  const handleAnalyze = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError("");
    setAnalysis("");
    setSections([]);
    setShowResults(false);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [
            {
              role: "user",
              content: `Here are 5 sentences someone wrote to describe themselves:\n\n${input}\n\nAnalyze only what they didn't say. Surface their blind spots.`,
            },
          ],
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || "API request failed");
      }

      const data = await res.json();
      const text = data.content[0].text;
      setAnalysis(text);
      const parsed = parseAnalysis(text);
      setSections(parsed);
      setShowResults(true);
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (e) {
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setInput("");
    setAnalysis("");
    setSections([]);
    setShowResults(false);
    setError("");
  };

  return (
    <div style={containerStyle}>
      <link
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600&family=Courier+Prime&family=DM+Mono&display=swap"
        rel="stylesheet"
      />
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
        *, *::before, *::after { box-sizing: border-box; }
        body { background: #0c0c0c; margin: 0; }
        textarea:focus { outline: none; }
        button:focus { outline: none; }
      `}</style>

      {!showResults ? (
        <div
          style={{
            opacity: 1,
            transition: "opacity 0.5s ease",
          }}
        >
          <div style={{ marginBottom: "3rem", marginTop: "clamp(2rem, 10vh, 6rem)" }}>
            <h1
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: "clamp(1.4rem, 5vw, 2rem)",
                fontWeight: 400,
                color: "#e0e0e0",
                margin: "0 0 0.75rem 0",
                lineHeight: 1.3,
              }}
            >
              The Blind Spot Detector
            </h1>
            <p
              style={{
                fontFamily: "'Courier Prime', 'DM Mono', monospace",
                fontSize: "0.8rem",
                color: "#555",
                margin: 0,
                lineHeight: 1.7,
              }}
            >
              Write 5 sentences describing yourself.
              <br />
              We'll analyze what you didn't say.
            </p>
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="I am..."
            rows={7}
            style={{
              width: "100%",
              background: "#0c0c0c",
              border: "1px solid #222",
              borderRadius: 0,
              color: "#c8c8c8",
              fontFamily: "'Courier Prime', 'DM Mono', monospace",
              fontSize: "0.95rem",
              lineHeight: "1.8",
              padding: "1.25rem",
              resize: "vertical",
              transition: "border-color 0.3s ease",
            }}
            onFocus={(e) => (e.target.style.borderColor = "#4a3a2a")}
            onBlur={(e) => (e.target.style.borderColor = "#222")}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "1rem",
            }}
          >
            <span
              style={{
                fontFamily: "'Courier Prime', monospace",
                fontSize: "0.7rem",
                color: lineCount >= 5 ? "#4a6" : "#444",
              }}
            >
              {lineCount}/5 sentences
            </span>
            <button
              onClick={handleAnalyze}
              disabled={loading || !input.trim()}
              style={{
                background: "#0c0c0c",
                border: `1px solid ${!input.trim() ? "#1a1a1a" : "#444"}`,
                borderRadius: 0,
                color: loading ? "#444" : !input.trim() ? "#333" : "#c8c8c8",
                fontFamily: "'Courier Prime', 'DM Mono', monospace",
                fontSize: "0.9rem",
                fontWeight: 600,
                padding: "0.85rem 2rem",
                cursor: loading || !input.trim() ? "default" : "pointer",
                transition: "all 0.3s ease",
                letterSpacing: "0.03em",
              }}
              onMouseEnter={(e) => {
                if (!loading && input.trim()) {
                  e.target.style.borderColor = "#888";
                  e.target.style.color = "#fff";
                }
              }}
              onMouseLeave={(e) => {
                if (!loading && input.trim()) {
                  e.target.style.borderColor = "#444";
                  e.target.style.color = "#c8c8c8";
                }
              }}
            >
              Find My Blind Spots
            </button>
          </div>

          {loading && <PulsingText text="Reading the shape of your words…" />}

          {error && (
            <div
              style={{
                fontFamily: "'Courier Prime', monospace",
                fontSize: "0.85rem",
                color: "#a55",
                marginTop: "2rem",
                textAlign: "center",
              }}
            >
              {error}
            </div>
          )}
        </div>
      ) : (
        <div ref={resultRef}>
          <button
            onClick={handleReset}
            style={{
              background: "none",
              border: "none",
              color: "#444",
              fontFamily: "'Courier Prime', monospace",
              fontSize: "0.8rem",
              padding: "0",
              cursor: "pointer",
              marginBottom: "2rem",
            }}
            onMouseEnter={(e) => (e.target.style.color = "#888")}
            onMouseLeave={(e) => (e.target.style.color = "#444")}
          >
            ← Start over
          </button>

          <div
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: "clamp(1.2rem, 4vw, 1.5rem)",
              color: "#e0e0e0",
              marginBottom: "2.5rem",
            }}
          >
            Your Blind Spots
          </div>

          {sections.map((s, i) => (
            <Section
              key={i}
              number={s.number}
              title={s.title}
              body={s.body}
              delay={i * 300}
            />
          ))}

          <div
            style={{
              fontFamily: "'Courier Prime', monospace",
              fontSize: "0.8rem",
              color: "#444",
              fontStyle: "italic",
              marginTop: "1rem",
              marginBottom: "1rem",
              opacity: 0,
              animation: "fadeIn 0.6s ease forwards",
              animationDelay: `${sections.length * 300 + 300}ms`,
            }}
          >
            The most important things are always the ones we forgot to mention.
            <style>{`
              @keyframes fadeIn {
                to { opacity: 1; }
              }
            `}</style>
          </div>

          <div
            style={{
              opacity: 0,
              animation: "fadeIn 0.6s ease forwards",
              animationDelay: `${sections.length * 300 + 600}ms`,
            }}
          >
            <PublishPanel input={input} analysis={analysis} sections={sections} />
          </div>
        </div>
      )}
    </div>
  );
}
