import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider } from './ThemeContext';

// Screens
import LandingScreen from './LandingScreen';
import RegisterScreen from './Register';
import LoginScreen from './LoginScreen';
import HomeScreen from './HomeScreen';
import ProfileScreen from './ProfileScreen';
import CreateAdSelection from './CreateAdSelection';
import CreateAdDetails from './CreateAdDetails';
import DraftAdsDashboard from './DraftAdsDashboard';
import PublishedAdsDashboard from './PublishedAdsDashboard';
import PublishFinalTargeting from './PublishFinalTargeting';
import MapSelectionScreen from './MapSelectionScreen';
import VideoAdContentScreen from './VideoAdContentScreen';
import ImageAdContentScreen from './ImageAdContentScreen';
import BannerAdContentScreen from './BannerAdContentScreen';

const Stack = createNativeStackNavigator();

export default function App() {
    const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

    // This function will be passed to screens to update auth state
    const checkAuth = async () => {
        const token = await AsyncStorage.getItem('session_token');
        setIsLoggedIn(!!token);
    };

    useEffect(() => {
        checkAuth();
    }, []);

    if (isLoggedIn === null) return null;

    return (
        <ThemeProvider>
            <NavigationContainer>
                <Stack.Navigator id="root" screenOptions={{ headerShown: false }}>
                    {isLoggedIn ? (
                        <>
                            {/* Pass checkAuth to Profile for Logout */}
                            <Stack.Screen name="MainApp">
                                {(props) => <HomeScreen {...props} />}
                            </Stack.Screen>
                            <Stack.Screen name="CreateAd" component={CreateAdSelection} />
                            <Stack.Screen name="AdUserDetails" component={CreateAdDetails} />
                            <Stack.Screen name="CreatedAds" component={DraftAdsDashboard} />
                            <Stack.Screen name="PublishedAds" component={PublishedAdsDashboard} />
                            <Stack.Screen name="MapSelection" component={MapSelectionScreen} />
                            <Stack.Screen name="AdPublish" component={PublishFinalTargeting} />
                            <Stack.Screen name="Profile">
                                {(props) => <ProfileScreen {...props} onLogout={checkAuth} />}
                            </Stack.Screen>
                            <Stack.Screen name="VideoAd" component={VideoAdContentScreen} />
                            <Stack.Screen name="ImageAd" component={ImageAdContentScreen} />
                            <Stack.Screen name="BannerAd" component={BannerAdContentScreen} />
                        </>
                    ) : (
                        <>
                            {/* Pass checkAuth to Login for Login */}
                            <Stack.Screen name="Landing" component={LandingScreen} />
                            <Stack.Screen name="Register" component={RegisterScreen} />
                            <Stack.Screen name="Login">
                                {(props) => <LoginScreen {...props} onLoginSuccess={checkAuth} />}
                            </Stack.Screen>
                        </>
                    )}
                </Stack.Navigator>
            </NavigationContainer>
        </ThemeProvider>
    );
}