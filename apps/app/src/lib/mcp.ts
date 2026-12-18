import { SITE_ORIGIN } from "@/constants";

const MCP_ENDPOINT_PATH = "/mcp";

export function getMcpEndpointUrl(origin: string = SITE_ORIGIN) {
  return `${origin}${MCP_ENDPOINT_PATH}`;
}
