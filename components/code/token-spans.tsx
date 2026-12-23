import type { TokenKind, TokenLine } from "@/lib/highlight/tokenize";

const tokenClass: Record<TokenKind, string | undefined> = {
  key: "tok-key",
  string: "tok-string",
  literal: "tok-literal",
  punct: "tok-punct",
  comment: "tok-comment",
  plain: undefined
};

export function renderTokens(tokens: TokenLine) {
  return tokens.map((token, index) => (
    <span key={index} className={tokenClass[token.kind]}>
      {token.text}
    </span>
  ));
}
