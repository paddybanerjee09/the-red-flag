import { lstat, mkdtemp, realpath, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export async function outsideGit(directory: string) {
  const root = await realpath(directory);
  for (let here = root; ; here = dirname(here)) {
    // A linked worktree has a .git file. Reject symlinks, including dangling ones, too.
    const marker = await lstat(join(here, ".git")).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
    if (marker) throw new Error("Review output must be outside Git");
    if (dirname(here) === here) return root;
  }
}

export async function writeReview(html: string, parent = tmpdir()): Promise<string> {
  const root = await outsideGit(parent);
  const fresh = await mkdtemp(join(root, "luna-review-"));
  const directory = await outsideGit(fresh);
  if (directory !== fresh) throw new Error("Review directory changed");
  const file = join(directory, "review.html");
  await writeFile(file, html, { flag: "wx", mode: 0o600 });
  return file;
}
