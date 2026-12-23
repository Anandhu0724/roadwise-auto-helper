import { View } from "react-native";

import { Screen } from "@/components/Screen";
import { Text } from "@/components/ui/Text";

const SECTIONS = [
  [
    "What we keep",
    "Your email, the name and phone number you add, the emergency contact and home address you add, your vehicles and their documents' dates, the drives you record (time, distance and top speed, not the route), diagnosis history, breakdown requests with their location, and wash bookings with their address.",
  ],
  [
    "Diagnosis",
    "When you run a check, your symptoms, vehicle details, fault code and any photo are sent to an AI service to produce the result. The photo is not stored by AutomatA.",
  ],
  [
    "Location and maps",
    "Your location is read only when you use SOS, pin a wash address or record a drive. While a drive is recording, your position is used on this phone to measure distance and speed and is not sent anywhere. Maps and garage listings come from OpenStreetMap, which receives the area being viewed.",
  ],
  [
    "Sharing",
    "Your details reach a garage only when you choose to send or share them.",
  ],
  ["Deleting", "Delete your account from the Account screen to remove your data."],
] as const;

export default function PrivacyScreen() {
  return (
    <Screen>
      <View className="gap-group px-margin pt-inset">
        {SECTIONS.map(([title, body]) => (
          <View key={title} className="gap-stack">
            <Text variant="subtitle">{title}</Text>
            <Text className="text-muted-foreground">{body}</Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}
