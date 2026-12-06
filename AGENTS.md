# Read-only review evidence

Use the review platform's native read-only tools. For Preloop, capture at least
one standalone successful command that prints a changed file or the bound patch,
for example `cat linux-screen/mouse-buttons.mjs` when that file is in the diff.
Do not pipe that evidence read, redirect its output, or append other commands
with semicolons: a later successful command does not prove the read succeeded.
This is an evidence-capture requirement, not a substitute for reviewing the
complete diff and relevant context. Do not execute repository code in a
read-only review, fabricate evidence, or disable inspection/result validation.
