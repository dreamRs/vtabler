// Undo and redo

const MAX_HISTORY = 100;

export function resetHistory(x) {
  x.undoStack = [];
  x.redoStack = [];
}

export function pushHistory(x, batch) {
  if (!x.undo || batch.length < 1) return;
  x.undoStack.push(batch);
  if (x.undoStack.length > MAX_HISTORY) x.undoStack.shift();
  x.redoStack = [];
}
