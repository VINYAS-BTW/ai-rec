import { lookup } from "node:dns/promises";

export const dynamic = "force-dynamic";

/** Docker Desktop's name for this computer. Containers cannot reach this app as "localhost". */
const DOCKER_HOST = "host.docker.internal";

/** This app's webhook address, as seen from this computer and from Docker, and which one to suggest. */
export async function GET(request) {
  const { port } = new URL(request.url);
  const docker = await lookup(DOCKER_HOST).then(
    () => true,
    () => false,
  );
  const address = (host) => `http://${host}:${port}/api/webhook`;
  return Response.json({ docker, local: address("localhost"), fromDocker: address(DOCKER_HOST) });
}
