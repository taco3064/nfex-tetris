import { configureStore, isImmutableDefault, isPlain } from '@reduxjs/toolkit';
import { isImmutable } from 'immutable';
import rootReducer from '../reducers';
import { MOVE_BLOCK } from '../unit/reducerType';

const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({
    // Immutable.js collections enforce their own immutability, so the check need not walk them.
    immutableCheck: {
      isImmutable: (value) => isImmutableDefault(value) || isImmutable(value),
    },
    // The root state is an Immutable Map: treat Immutable collections as serializable
    // and read their entries through the Immutable API.
    serializableCheck: {
      isSerializable: (value) => isPlain(value) || isImmutable(value),
      getEntries: (value) => (isImmutable(value) ? value.entries() : Object.entries(value)),
      // `cur` and the MOVE_BLOCK payload hold a Block class instance, a known non-plain value.
      ignoredPaths: ['cur'],
      ignoredActions: [MOVE_BLOCK],
    },
  }),
});

export default store;
