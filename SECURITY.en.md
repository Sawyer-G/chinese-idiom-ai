# Security Policy

## Reporting vulnerabilities

Please do not disclose exploit details in public channels.

Preferred reporting flow:
- Use the repository's private security channel if one is configured, such as GitHub Security Advisories.
- If no private channel is configured, open a minimal public issue that only states a security concern exists, without exploit details.

Include:
- Description of the issue
- Reproduction steps
- Potential impact
- Suggested remediation (optional)

## Secrets policy

- Never commit API keys, passwords, tokens, or private keys.
- Store secrets only in `.env` files.
- Use `backend/.env.example` and `frontend/.env.example` as templates.
