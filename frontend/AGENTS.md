# Frontend Rules

- Follow the existing folder structure and component patterns in `frontend/`.
- Reuse existing UI components and Tailwind classes before creating new ones.
- Always handle loading, empty, and error states for every API call.
- Avoid `any` if using TypeScript; keep props and API response types explicit.
- Keep API calls in a dedicated service/helper layer rather than scattered inside UI components.
- Never hardcode backend URLs or secrets—use environment variables.

- Use the `shadcn` MCP server to look up and reuse existing shadcn/ui components before writing custom UI primitives.