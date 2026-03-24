import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    TouchableOpacity,
    Dimensions,
    StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

export default function LandingScreen({ navigation }: any) {
    // Animation Values
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const logoScale = useRef(new Animated.Value(0.9)).current;

    const textOpacity = useRef(new Animated.Value(0)).current;
    const textTranslateY = useRef(new Animated.Value(20)).current;

    const buttonsOpacity = useRef(new Animated.Value(0)).current;
    const buttonsTranslateY = useRef(new Animated.Value(30)).current;

    useEffect(() => {
        // 1. Logo fades in and scales up
        Animated.parallel([
            Animated.timing(logoOpacity, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
            }),
            Animated.timing(logoScale, {
                toValue: 1,
                duration: 1200,
                useNativeDriver: true,
            }),
        ]).start(() => {
            // 2. Tagline fades in and slides up
            Animated.parallel([
                Animated.timing(textOpacity, {
                    toValue: 1,
                    duration: 600,
                    useNativeDriver: true,
                }),
                Animated.timing(textTranslateY, {
                    toValue: 0,
                    duration: 600,
                    useNativeDriver: true,
                }),
            ]).start(() => {
                // 3. Buttons slide up with glow effect
                Animated.parallel([
                    Animated.timing(buttonsOpacity, {
                        toValue: 1,
                        duration: 500,
                        useNativeDriver: true,
                    }),
                    Animated.timing(buttonsTranslateY, {
                        toValue: 0,
                        duration: 500,
                        useNativeDriver: true,
                    }),
                ]).start();
            });
        });
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

            {/* Background Gradient */}
            <LinearGradient
                colors={['#101524', '#05070d']}
                style={StyleSheet.absoluteFillObject}
            />

            {/* Floating Particles/Glow could be simulated with subtle gradients */}
            <View style={styles.glowCircle1} />
            <View style={styles.glowCircle2} />

            {/* Main Content */}
            <View style={styles.content}>

                {/* Animated Logo Section */}
                <Animated.View
                    style={[
                        styles.logoContainer,
                        {
                            opacity: logoOpacity,
                            transform: [{ scale: logoScale }],
                        },
                    ]}
                >
                    <Animated.Image
                        source={require('./logo-full-white (1).png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                    <Text style={styles.appName}>The AD Creator</Text>
                </Animated.View>

                {/* Animated Tagline */}
                <Animated.View
                    style={[
                        styles.textContainer,
                        {
                            opacity: textOpacity,
                            transform: [{ translateY: textTranslateY }],
                        },
                    ]}
                >
                    <Text style={styles.tagline}>Reach Your Customers</Text>
                    <Text style={styles.taglineHighlight}>with Precision.</Text>
                </Animated.View>

            </View>

            {/* Animated Action Buttons */}
            <Animated.View
                style={[
                    styles.footer,
                    {
                        opacity: buttonsOpacity,
                        transform: [{ translateY: buttonsTranslateY }],
                    },
                ]}
            >
                <TouchableOpacity
                    style={styles.primaryBtnWrap}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('Register')}
                >
                    <LinearGradient
                        colors={['#FF6B00', '#FF3B30']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.primaryBtn}
                    >
                        <Text style={styles.primaryBtnText}>Get Started</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.secondaryBtn}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('Login')}
                >
                    <Text style={styles.secondaryBtnText}>Login</Text>
                </TouchableOpacity>
            </Animated.View>

        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#05070d',
    },
    glowCircle1: {
        position: 'absolute',
        top: height * 0.1,
        left: -width * 0.2,
        width: width * 0.8,
        height: width * 0.8,
        borderRadius: width * 0.4,
        backgroundColor: 'rgba(255, 107, 0, 0.08)',
        transform: [{ scale: 1.5 }],
    },
    glowCircle2: {
        position: 'absolute',
        bottom: height * 0.2,
        right: -width * 0.2,
        width: width * 0.8,
        height: width * 0.8,
        borderRadius: width * 0.4,
        backgroundColor: 'rgba(255, 59, 48, 0.08)',
        transform: [{ scale: 1.5 }],
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 30,
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    logo: {
        width: 200,
        height: 100,
        marginBottom: 16,
    },
    appName: {
        fontSize: 28,
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: 2,
        marginTop: -10,
    },
    textContainer: {
        alignItems: 'center',
    },
    tagline: {
        fontSize: 18,
        color: '#EAEAEA',
        fontWeight: '500',
        textAlign: 'center',
        letterSpacing: 0.5,
    },
    taglineHighlight: {
        fontSize: 20,
        color: '#FF6B00',
        fontWeight: '700',
        textAlign: 'center',
        marginTop: 6,
    },
    footer: {
        paddingHorizontal: 24,
        paddingBottom: 50,
        gap: 16,
    },
    primaryBtnWrap: {
        borderRadius: 16,
        elevation: 8,
        shadowColor: '#FF3B30',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    primaryBtn: {
        height: 58,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    primaryBtnText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    secondaryBtn: {
        height: 58,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    secondaryBtnText: {
        color: '#EAEAEA',
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});
