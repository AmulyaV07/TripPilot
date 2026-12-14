// Provides types frontend utilities.
// Documents the shared API client contract with editor-visible JSDoc.
/**
 * @typedef {Object} ApiClient
 * @property {(scenario: string) => Promise<{runId: string, scenario: string}>} startRun
 * @property {(runId: string, scenario: string, onEvent: (event: Object) => void, signal?: AbortSignal) => Promise<void>} subscribeToRun
 * @property {() => Promise<Array<Object>>} listTrips
 * @property {(trip: Object) => Promise<Object>} createTrip
 * @property {(id: string) => Promise<Object|undefined>} getTrip
 * @property {(trip: Object) => Promise<Object>} updateTrip
 * @property {(id: string) => Promise<Object|undefined>} archiveTrip
 * @property {(id: string) => Promise<Object|undefined>} deleteTrip
 * @property {(trip: Object) => Promise<Object>} restoreTrip
 * @property {(tripId?: string) => Promise<Array<Object>>} listChats
 * @property {() => Promise<Array<Object>>} listChatThreads
 * @property {(id: string) => Promise<Object|undefined>} getChatThread
 * @property {(thread: Object) => Promise<Object>} updateChatThread
 * @property {(id: string) => Promise<void>} deleteChatThread
 * @property {(message: Object) => Promise<Object>} addChatMessage
 * @property {() => Promise<Array<Object>>} listSaved
 * @property {() => Promise<Array<Object>>} listDiscoveries
 * @property {(item: Object) => Promise<Object>} saveItem
 * @property {(id: string) => Promise<void>} removeSavedItem
 * @property {() => Promise<Object>} getHomeWeather
 * @property {() => Promise<Array<Object>>} listCollections
 * @property {() => Promise<Array<Object>>} listGuides
 * @property {() => Promise<Array<Object>>} listTransportOptions
 * @property {() => Promise<Array<Object>>} listBookings
 * @property {(booking: Object) => Promise<Object>} addBooking
 * @property {(booking: Object) => Promise<Object>} updateBooking
 * @property {(id: string) => Promise<boolean>} deleteBooking
 * @property {(tripId: string) => Promise<Object|null>} getShareLink
 * @property {(tripId: string) => Promise<Object>} createShareLink
 * @property {(tripId: string) => Promise<boolean>} revokeShareLink
 * @property {(token: string) => Promise<Object|null>} getSharedTrip
 * @property {(tripId: string) => Promise<Array<Object>>} listInvites
 * @property {(tripId: string, email: string, role: string) => Promise<Object>} inviteToTrip
 * @property {(inviteId: string, role: string) => Promise<boolean>} updateInviteRole
 * @property {(inviteId: string) => Promise<boolean>} removeInvite
 * @property {(token: string) => Promise<boolean>} acceptInvite
 * @property {(file: Object) => Promise<Object>} extractReceipt
 * @property {() => Promise<Array<Object>>} listAgents
 * @property {(agent: Object) => Promise<Object>} createAgent
 * @property {(id: string, status: string) => Promise<boolean>} updateAgentStatus
 * @property {(id: string) => Promise<boolean>} deleteAgent
 * @property {() => Promise<boolean>} markAllUpdatesRead
 * @property {(collection: Object) => Promise<Object>} createCollection
 * @property {(collection: Object) => Promise<Object>} updateCollection
 * @property {(id: string) => Promise<boolean>} deleteCollection * @property {() => Promise<Array<Object>>} listUpdates
 * @property {() => Promise<Array<Object>>} listWatches
 * @property {() => Promise<Array<Object>>} listNotifications
 * @property {() => Promise<Object>} getPreferences
 * @property {(preferences: Object) => Promise<Object>} savePreferences
 * @property {(tripId: string) => Promise<Object|undefined>} getTripPreferences
 * @property {(preferences: Object) => Promise<Object>} saveTripPreferences
 * @property {() => Promise<Object>} getProfile
 * @property {(profile: Object) => Promise<Object>} saveProfile
 * @property {() => Promise<Object>} getAssistantSettings
 * @property {(settings: Object) => Promise<Object>} saveAssistantSettings
 * @property {() => Promise<Array<Object>>} listRememberedPreferences
 * @property {(id: string) => Promise<boolean>} deleteRememberedPreference
 * @property {() => Promise<boolean>} forgetAllRememberedPreferences
 * @property {() => Promise<Object>} getNotificationSettings
 * @property {(settings: Object) => Promise<Object>} saveNotificationSettings
 * @property {() => Promise<Object>} exportData
 * @property {() => Promise<boolean>} deleteAllData
 * @property {(query: string) => Promise<Object>} search
 * @property {(submission: Object) => Promise<Object>} submitContact
 */
export {};
