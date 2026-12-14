// Defines shared index validation contracts.
export {
  GateFailure,
  UpstreamError,
  ValidationError,
  errorCodeSchema,
  locationFailureSchema,
  tripErrorSchema,
} from "./errors.js";
export {
  doneEventSchema,
  runEventSchema,
  runIdSchema,
  runStreamEventSchema,
} from "./events.js";
export {
  onboardingBasicsSchema,
  onboardingProfileSchema,
  onboardingTravelStyleSchema,
  onboardingTripIntentSchema,
} from "./onboarding.js";
export {
  authSessionSchema,
  emailContinueSchema,
  emailSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  verifyEmailSchema,
} from "./auth.js";
export {
  emptyStageResultSchema,
  stageResultSchema,
  stageStatusSchema,
} from "./stage.js";
export {
  criticInputSchema,
  criticOutputSchema,
  violationCodeSchema,
  violationSchema,
} from "./critic.js";
export {
  finalPlanSchema,
  plannerAgentOutputSchema,
  plannerInputSchema,
  plannerTraceSchema,
  runBudgetSchema,
} from "./planner.js";
export {
  budgetAgentOutputSchema,
  budgetAssumptionsSchema,
  budgetFeedbackSchema,
  budgetInputSchema,
  costBreakdownSchema,
  costCategorySchema,
  selectionModeSchema,
} from "./budget.js";
export {
  agentNameSchema,
  attractionsAgentOutputSchema,
  destinationInputSchema,
  forecastAgentInputSchema,
  planningInputSchema,
  stayAgentInputSchema,
  stayAgentOutputSchema,
  transportAgentOutputSchema,
  weatherAgentOutputSchema,
} from "./agents.js";
export {
  transportComfortSchema,
  transportModeSchema,
  transportOptionSchema,
  transportPickLabelSchema,
  transportPickSchema,
  transportPicksSchema,
} from "./transport.js";
export {
  attractionsInputSchema,
  attractionsOutputSchema,
  cityQuerySchema,
  coordinatesSchema,
  flightsInputSchema,
  flightsOutputSchema,
  geocodeMatchSchema,
  geocodeOutputSchema,
  routeInputSchema,
  routeOutputSchema,
  stayOptionSchema,
  staysInputSchema,
  staysOutputSchema,
  weatherDaySchema,
  weatherInputSchema,
  weatherOutputSchema,
} from "./tools.js";
export {
  itineraryDaySchema,
  itineraryItemSchema,
  itinerarySchema,
  placeEntitySchema,
  placeTypeSchema,
  storedTripRequestSchema,
  tripRequestSchema,
} from "./trip.js";
export {
  collectionInputSchema,
  collectionItemInputSchema,
  collectionItemSchema,
  collectionPatchSchema,
  collectionReorderSchema,
  collectionSchema,
  guideInputSchema,
  guidePatchSchema,
  guidePublishSchema,
  guidePlaceSchema,
  guideSaveResultSchema,
  guideSchema,
  guideSearchSchema,
  guideStatusSchema,
  savedPlaceInputSchema,
} from "./library.js";
export {
  bookingSchema,
  chatMessageSchema,
  chatThreadSchema,
  tripMediaSchema,
  tripPreferenceSchema,
  shareLinkSchema,
  tripInviteSchema,
  contactSubmissionSchema,
  discoverySchema,
  notificationSchema,
  runScenarioSchema,
  savedPlaceSchema,
  searchResultsSchema,
  tripSchema,
  updateSchema,
  agentSchema,
  userPreferencesSchema,
  profileSchema,
  assistantSettingsSchema,
  notificationSettingsSchema,
  rememberedPreferenceSchema,
  watchSchema,
} from "./ui.js";
export {
  agentWatchSchema,
  unreadCountSchema,
  watchCapabilitiesSchema,
  watchCheckSchema,
  watchCheckSummarySchema,
  watchCreateSchema,
  watchKindSchema,
  watchPatchSchema,
  watchScheduleSchema,
  watchStatusSchema,
  watchTargetSchema,
  watchUpdateSchema,
} from "./watch.js";
export {
  acceptInviteResultSchema,
  inviteInputSchema,
  inviteRolePatchSchema,
  inviteRoleSchema,
  inviteStatusSchema,
  publicTripSchema,
  shareLinkDtoSchema,
  tripInviteDtoSchema,
} from "./sharing.js";
export {
  bookingInputSchema,
  bookingPatchSchema,
  bookingStatusSchema,
  bookingTypeSchema,
} from "./bookings.js";
export {
  ALLOWED_MEDIA_TYPES,
  MAX_MEDIA_BYTES,
  mediaTypeSchema,
  tripMediaDtoSchema,
} from "./media.js";
export { receiptExtractionSchema } from "./receipts.js";
export {
  localEventSchema,
  localEventsOutputSchema,
  eventsQuerySchema,
} from "./local-events.js";
export {
  assistantQuerySchema,
  assistantReplySchema,
  researchKindSchema,
  researchQuerySchema,
  researchResultSchema,
} from "./research.js";
export { guideForCity } from "./guide.js";
