import { Nunito_500Medium } from '@expo-google-fonts/nunito/500Medium';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppearanceProvider, useAppearance } from '@/components/appearance-provider';
import { RestartProvider } from '@/components/restart-provider';
import { TodayProvider } from '@/components/today-provider';
import { Radius, Typography } from '@/constants/theme';
import { DATABASE_NAME, prepareDatabase } from '@/db/database';
import { useTheme } from '@/hooks/use-theme';
import { strings } from '@/i18n';

/** Expo Router shows this when any screen, or the start of the app, fails. */
export { ErrorScreen as ErrorBoundary } from '@/components/error-screen';

// Keep the logo on the screen until the fonts and the database are ready.
SplashScreen.preventAutoHideAsync();

type TabIconProps = {
  name: SymbolViewProps['name'];
  color: ColorValue;
  focused: boolean;
};

/** The open tab has a colored pill behind its icon. */
function TabIcon({ name, color, focused }: TabIconProps) {
  const theme = useTheme();

  return (
    <View style={[styles.tabIcon, focused && { backgroundColor: theme.highlight }]}>
      <SymbolView name={name} tintColor={color} size={24} />
    </View>
  );
}

/** Builds the tabBarIcon function for one tab. */
function tabIcon(name: SymbolViewProps['name']) {
  return function renderTabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <TabIcon name={name} color={color} focused={focused} />;
  };
}

/** The bottom tabs. Each tab is a file in this folder. */
function AppTabs() {
  const theme = useTheme();
  const { scheme } = useAppearance();
  const insets = useSafeAreaInsets();

  // This part appears only when the database, the chosen look and today's expenses are ready.
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: theme.background },
          tabBarStyle: {
            // insets.bottom keeps the tabs above the phone's own navigation buttons.
            height: 68 + insets.bottom,
            backgroundColor: theme.card,
            borderTopColor: theme.border,
          },
          tabBarLabelStyle: styles.tabLabel,
          // The bar has a fixed height, so very large text would be cut off.
          tabBarAllowFontScaling: false,
          tabBarIconStyle: styles.tabIcon,
          tabBarActiveTintColor: theme.text,
          tabBarInactiveTintColor: theme.textSecondary,
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: strings.home.title,
            tabBarAccessibilityLabel: strings.home.title,
            tabBarIcon: tabIcon({ ios: 'house', android: 'home', web: 'home' }),
          }}
        />
        <Tabs.Screen
          name="scan"
          options={{
            title: strings.scan.title,
            tabBarAccessibilityLabel: strings.scan.title,
            tabBarIcon: tabIcon({
              ios: 'qrcode.viewfinder',
              android: 'qr_code_scanner',
              web: 'qr_code_scanner',
            }),
          }}
        />
        <Tabs.Screen
          name="reports"
          options={{
            title: strings.reports.title,
            tabBarAccessibilityLabel: strings.reports.title,
            tabBarIcon: tabIcon({ ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' }),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: strings.settings.title,
            tabBarAccessibilityLabel: strings.settings.title,
            tabBarIcon: tabIcon({ ios: 'gearshape', android: 'settings', web: 'settings' }),
          }}
        />
      </Tabs>
    </>
  );
}

/** The app frame: the fonts, the database, the chosen look, today and the tabs. */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_500Medium,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  // If a font fails to load, the phone's own font is still better than no app.
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={prepareDatabase}>
      <RestartProvider>
        <AppearanceProvider>
          <TodayProvider>
            <AppTabs />
          </TodayProvider>
        </AppearanceProvider>
      </RestartProvider>
    </SQLiteProvider>
  );
}

const styles = StyleSheet.create({
  tabIcon: {
    width: 56,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  tabLabel: {
    fontFamily: Typography.label.fontFamily,
    fontSize: 12,
    lineHeight: 16,
  },
});
