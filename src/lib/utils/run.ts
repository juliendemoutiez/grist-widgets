/** Run an action from an event handler. GristProvider has already reported a failed write. */
export function run(action: Promise<unknown>) {
  action.catch(() => {});
}
