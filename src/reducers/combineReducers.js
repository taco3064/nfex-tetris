import { Map } from 'immutable';

// Combines reducers into one reducer whose state is an Immutable Map
// (Redux's own combineReducers requires a plain-object state).
const combineReducers = (reducers) => {
  const keys = Object.keys(reducers);
  return (state = Map(), action) => state.withMutations((next) => {
    keys.forEach((key) => {
      const value = reducers[key](next.get(key), action);
      if (value === undefined) {
        const type = action && action.type;
        throw new Error(`Reducer "${key}" returned undefined for action "${type}".`);
      }
      next.set(key, value);
    });
  });
};

export default combineReducers;
