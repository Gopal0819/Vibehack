export const users = new Map(); // socketId -> { id, vibe, sparks }
export const rooms = new Map(); // roomId -> { users: Set(socketId), messages: [] }

// 5 minutes TTL
export const MESSAGE_TTL = 5 * 60 * 1000;

export function addUserToStore(socketId, user) {
  users.set(socketId, user);
}

export function getUserFromStore(socketId) {
  return users.get(socketId);
}

export function removeUserFromStore(socketId) {
  users.delete(socketId);
}

export function addSparksToUser(userId) {
  for (let [socketId, user] of users.entries()) {
    if (user.id === userId) {
      user.sparks = (user.sparks || 0) + 1;
      return user;
    }
  }
  return null;
}
