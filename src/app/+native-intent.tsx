// rewrite email links to the link screens
export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  try {
    const match = path.match(
      /^(?:[a-z][a-z0-9+.-]*:\/\/)?\/?(verify-email|reset-password)\/?(\?.*)?$/i,
    );
    if (match) return `/link/${match[1].toLowerCase()}${match[2] ?? ""}`;
    return path;
  } catch {
    return path;
  }
}
