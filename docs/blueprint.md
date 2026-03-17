# **App Name**: Pit Command

## Core Features:

- Real-time Battery Tracking: Allows team members to display and update battery status (ID, charge percentage, status, last used match number, internal resistance, timestamp) instantly across all connected mobile devices using a real-time database.
- Dashboard Overview: A centralized dashboard view showing all batteries as color-coded tiles (Green: READY, Yellow: CHARGING, Red: USED, Blue: COOLING), along with counts for each status. It leverages the Smart Battery Recommendation tool to display the 'Best Battery for Next Match' based on optimal charge, resistance, and usage history.
- Individual Battery Management: Dedicated mobile-first pages for each battery, accessible via QR code, displaying detailed information and featuring large, intuitive action buttons such as 'Mark Used', 'Start Charging', and 'Update Reading' for quick interaction in a fast-paced environment.
- QR Code Fast Access: Enables team members to scan physical QR codes attached to each battery to instantly navigate to that specific battery's individual management page, streamlining the process of checking and updating battery status.
- Firestore Backend: Robust integration with Firebase Firestore to ensure seamless battery data persistence, real-time synchronization across all devices, and multi-user read/write operations critical for a competitive pit environment.
- Smart Battery Recommendation: Automatically ranks batteries for the 'Best Battery for Next Match' based on an intelligent tool that considers highest charge percentage, lowest internal resistance, and recency of use, while excluding batteries that are cooling or recently used.
- Admin Setup Tools: Provides administrative utilities for efficient battery management, including bulk generation of battery entries (e.g., B1-B12) and support for bulk QR code generation, along with an admin page for editing the battery list.

## Style Guidelines:

- Primary color: A vibrant electric violet (#6E1BE3), chosen for its association with cutting-edge technology and energy, ensuring strong visibility and a dynamic feel against a dark background in a chaotic environment.
- Background color: A very dark, subtly purplish charcoal gray (#1F1A21), providing a sophisticated backdrop that minimizes glare and makes brighter UI elements and status indicators pop with clarity.
- Accent color: A bright, energetic electric blue (#4D7DFF), used for key interactive elements and highlights, offering clear contrast and an intuitive visual hierarchy alongside the primary violet.
- Status indicators: Utilize distinct, high-contrast colors (bright green for READY, vibrant yellow for CHARGING, clear red for USED, distinct blue for COOLING) to ensure immediate visual recognition of battery states, critical for rapid decision-making.
- Body and headline font: The 'Inter' sans-serif typeface, providing excellent readability across devices and screen sizes. Its neutral yet modern design supports the technical theme and ensures clear data presentation and action text in a high-pressure environment.
- Clear, intuitive, and high-contrast icons will be used to accompany large action buttons and to visually represent battery status, designed for immediate recognition with a quick glance in bright, chaotic surroundings.
- A mobile-first, single-column layout prioritizing large, finger-friendly tap targets and minimal text input. Key information will be displayed prominently and legibly for quick decision-making during high-stress competition moments.
- Subtle, fast animations and transitions for status updates and button presses to provide instant visual feedback without causing distraction or disrupting the rapid workflow of the robotics pit.