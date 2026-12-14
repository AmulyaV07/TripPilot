// Defines the validated onboarding profile and its individual step schemas.
import { z } from "zod";

export const onboardingBasicsSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name").max(60),
  lastName: z.string().trim().min(1, "Enter your last name").max(60),
  homeCity: z.string().trim().min(2, "Enter your home city").max(100),
  homeAddress: z.string().trim().max(180).optional().default(""),
  workAddress: z.string().trim().max(180).optional().default(""),
});

export const onboardingTripIntentSchema = z.object({
  tripInMind: z.enum(["yes", "no"], {
    error: "Choose whether you have a trip in mind",
  }),
});

export const onboardingTravelStyleSchema = z.object({
  pace: z.enum(["slow", "balanced", "full"], {
    error: "Choose a pace that feels right",
  }),
  interests: z
    .array(
      z.enum([
        "beaches",
        "culture",
        "food",
        "nature",
        "history",
        "nightlife",
        "wellness",
        "adventure",
      ]),
    )
    .min(1, "Choose at least one interest"),
  food: z
    .array(
      z.enum([
        "vegetarian",
        "vegan",
        "pescatarian",
        "halal",
        "kosher",
        "gluten-free",
        "no-preference",
      ]),
    )
    .min(1, "Choose a food preference"),
  budgetLevel: z.enum(["budget", "balanced", "premium", "luxury"], {
    error: "Choose a budget level",
  }),
});

export const onboardingProfileSchema = z.object({
  basics: onboardingBasicsSchema,
  tripIntent: onboardingTripIntentSchema,
  travelStyle: onboardingTravelStyleSchema,
});

/** @typedef {import("zod").infer<typeof onboardingProfileSchema>} OnboardingProfile */
