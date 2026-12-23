export type HighlightLang = "json" | "yaml" | "env";
export type TokenKind = "key" | "string" | "literal" | "punct" | "comment" | "plain";
export type Token = { kind: TokenKind; text: string };
export type TokenLine = Token[];

const NUMBER_RE = /^[-+]?(?:\d[\d_]*)?\.?\d+(?:[eE][-+]?\d+)?$/;
const YAML_LITERAL_RE = /^(?:true|false|yes|no|on|off|null|~|\.inf|-\.inf|\.nan)$/i;
const ENV_LINE_RE = /^(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=/;

function push(tokens: Token[], kind: TokenKind, text: string) {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.kind === kind) last.text += text;
  else tokens.push({ kind, text });
}

function scalarKind(value: string): TokenKind {
  if (NUMBER_RE.test(value) || YAML_LITERAL_RE.test(value)) return "literal";
  return "string";
}

/* ---------- JSON ---------- */

const JSON_RE =
  /("(?:[^"\\]|\\.)*"?)(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)|\b(true|false|null)\b|([{}[\],:])|(\s+)|([^\s"{}[\],:]+)/g;

function tokenizeJsonLine(line: string): TokenLine {
  const tokens: Token[] = [];
  JSON_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = JSON_RE.exec(line))) {
    const [, str, colon, num, lit, punct, ws, other] = match;
    if (str !== undefined) {
      push(tokens, colon ? "key" : "string", str);
      if (colon) push(tokens, "punct", colon);
    } else if (num !== undefined) push(tokens, "literal", num);
    else if (lit !== undefined) push(tokens, "literal", lit);
    else if (punct !== undefined) push(tokens, "punct", punct);
    else if (ws !== undefined) push(tokens, "plain", ws);
    else push(tokens, "plain", other);
  }
  return tokens;
}

/* ---------- YAML ---------- */

/** Index of a `#` comment start outside quotes (line start or after whitespace), or -1. */
function findCommentStart(text: string, offset = 0): number {
  let quote: string | null = null;
  for (let i = offset; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\" && quote === '"') i += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      if (i === 0 || /[\s:[{,=-]/.test(text[i - 1])) quote = ch;
    } else if (ch === "#" && (i === 0 || /\s/.test(text[i - 1]))) {
      return i;
    }
  }
  return -1;
}

const YAML_VALUE_RE =
  /("(?:[^"\\]|\\.)*"?|'(?:[^']|'')*'?)|([&*][^\s,[\]{}]+)|([[\]{},])|(\s+)|([^\s,[\]{}]+(?:[^\S\n]+[^\s,[\]{}]+)*)/g;

function tokenizeYamlBlockValue(tokens: Token[], value: string) {
  const lead = value.match(/^\s*/)?.[0] ?? "";
  const core = value.slice(lead.length).trimEnd();
  push(tokens, "plain", lead);
  const anchor = /^([&*][^\s]+)(\s*)/.exec(core);
  if (anchor) {
    push(tokens, "literal", anchor[1]);
    push(tokens, "plain", anchor[2]);
    const rest = core.slice(anchor[0].length);
    if (rest) push(tokens, /^["']/.test(rest) ? "string" : scalarKind(rest), rest);
  } else if (/^[|>][-+0-9]*$/.test(core)) {
    push(tokens, "punct", core);
  } else if (/^["']/.test(core)) {
    push(tokens, "string", core);
  } else {
    push(tokens, scalarKind(core), core);
  }
  push(tokens, "plain", value.slice(lead.length + core.length));
}

function tokenizeYamlValue(tokens: Token[], value: string, inFlow: boolean) {
  if (!inFlow) {
    tokenizeYamlBlockValue(tokens, value);
    return;
  }
  YAML_VALUE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = YAML_VALUE_RE.exec(value))) {
    const [, quoted, anchor, flow, ws, bare] = match;
    if (quoted !== undefined) push(tokens, "string", quoted);
    else if (anchor !== undefined) push(tokens, "literal", anchor);
    else if (flow !== undefined) push(tokens, "punct", flow);
    else if (ws !== undefined) push(tokens, "plain", ws);
    else {
      const keyMatch = /^(.*?)(:)(\s|$)/.exec(bare);
      if (keyMatch) {
        push(tokens, "key", keyMatch[1]);
        push(tokens, "punct", keyMatch[2]);
        push(tokens, "plain", keyMatch[3]);
        const rest = bare.slice(keyMatch[0].length);
        if (rest) push(tokens, scalarKind(rest), rest);
      } else push(tokens, scalarKind(bare), bare);
    }
  }
}

const YAML_KEY_RE =
  /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s#'"[\]{},][^#]*?)(\s*:)(?=\s|$)/;

function tokenizeYamlLine(line: string): TokenLine {
  const tokens: Token[] = [];
  const commentAt = findCommentStart(line);
  const body = commentAt >= 0 ? line.slice(0, commentAt) : line;
  const comment = commentAt >= 0 ? line.slice(commentAt) : "";

  const indent = body.match(/^\s*/)?.[0] ?? "";
  push(tokens, "plain", indent);
  let rest = body.slice(indent.length);

  if (/^(?:---|\.\.\.)(?=\s|$)/.test(rest)) {
    push(tokens, "punct", rest.slice(0, 3));
    rest = rest.slice(3);
  }

  let marker: RegExpExecArray | null;
  while ((marker = /^-(?:\s+|$)/.exec(rest))) {
    push(tokens, "punct", "-");
    push(tokens, "plain", marker[0].slice(1));
    rest = rest.slice(marker[0].length);
  }

  const key = YAML_KEY_RE.exec(rest);
  if (key) {
    push(tokens, "key", key[1]);
    push(tokens, "punct", key[2]);
    rest = rest.slice(key[0].length);
  }

  if (rest) tokenizeYamlValue(tokens, rest, /^\s*[[{]/.test(rest));
  push(tokens, "comment", comment);
  return tokens;
}

/* ---------- .env ---------- */

function tokenizeEnvLine(line: string): TokenLine {
  const tokens: Token[] = [];
  const indent = line.match(/^\s*/)?.[0] ?? "";
  push(tokens, "plain", indent);
  let rest = line.slice(indent.length);

  if (rest.startsWith("#")) {
    push(tokens, "comment", rest);
    return tokens;
  }

  const exportMatch = /^export(\s+)/.exec(rest);
  if (exportMatch) {
    push(tokens, "literal", "export");
    push(tokens, "plain", exportMatch[1]);
    rest = rest.slice(exportMatch[0].length);
  }

  const assign = /^([A-Za-z_][A-Za-z0-9_.-]*)(\s*=\s*)/.exec(rest);
  if (!assign) {
    push(tokens, "plain", rest);
    return tokens;
  }
  push(tokens, "key", assign[1]);
  push(tokens, "punct", assign[2]);
  rest = rest.slice(assign[0].length);

  const commentAt = findCommentStart(rest);
  const value = commentAt >= 0 ? rest.slice(0, commentAt) : rest;
  const valueTrimmed = value.trimEnd();
  push(tokens, /^["']/.test(valueTrimmed) ? "string" : scalarKind(valueTrimmed), valueTrimmed);
  push(tokens, "plain", value.slice(valueTrimmed.length));
  if (commentAt >= 0) push(tokens, "comment", rest.slice(commentAt));
  return tokens;
}

/* ---------- public API ---------- */

export function tokenizeLine(line: string, lang: HighlightLang): TokenLine {
  if (lang === "json") return tokenizeJsonLine(line);
  if (lang === "env") return tokenizeEnvLine(line);
  return tokenizeYamlLine(line);
}

export function tokenizeLines(text: string, lang: HighlightLang): TokenLine[] {
  const lines = text.split(/\r\n|\r|\n/);
  if (lang !== "yaml") return lines.map((line) => tokenizeLine(line, lang));

  const result: TokenLine[] = [];
  let blockIndent: number | null = null;
  for (const line of lines) {
    const indent = line.match(/^\s*/)?.[0].length ?? 0;
    const isBlank = line.trim() === "";
    if (blockIndent !== null && (isBlank || indent > blockIndent)) {
      const lead = line.match(/^\s*/)?.[0] ?? "";
      const tokens: Token[] = [];
      push(tokens, "plain", lead);
      push(tokens, "string", line.slice(lead.length));
      result.push(tokens);
      continue;
    }
    blockIndent = null;
    const tokens = tokenizeYamlLine(line);
    result.push(tokens);
    const last = [...tokens].reverse().find((t) => t.kind !== "comment" && t.text.trim());
    if (last?.kind === "punct" && /^[|>][-+0-9]*$/.test(last.text.trim())) blockIndent = indent;
  }
  return result;
}

export function guessLang(text: string): HighlightLang {
  const trimmed = text.trimStart();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return "json";
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  if (lines.length === 0) return "yaml";
  const envLines = lines.filter((line) => ENV_LINE_RE.test(line)).length;
  return envLines / lines.length >= 0.8 ? "env" : "yaml";
}
