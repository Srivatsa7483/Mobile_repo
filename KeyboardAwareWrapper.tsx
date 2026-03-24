import React from 'react';
import { StyleSheet, ViewStyle, Platform, Keyboard, TouchableWithoutFeedback, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

interface KeyboardAwareWrapperProps {
    children: React.ReactNode;
    style?: ViewStyle | ViewStyle[];
    contentContainerStyle?: ViewStyle | ViewStyle[];
}

export const KeyboardAwareWrapper: React.FC<KeyboardAwareWrapperProps> = ({
    children,
    style,
    contentContainerStyle,
}) => {
    return (
        <KeyboardAwareScrollView
            style={[styles.container, style]}
            contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
            // Advanced scrolling and positioning features
            enableOnAndroid={true}
            extraScrollHeight={Platform.OS === 'ios' ? 40 : 60} // Extra space between keyboard and input
            extraHeight={Platform.OS === 'ios' ? 80 : 100} // Adds buffer to calculate scroll position
            keyboardShouldPersistTaps="handled" // Allows buttons to be tapped while keyboard is open
            showsVerticalScrollIndicator={false}
            bounces={false}
            enableAutomaticScroll={true}
            keyboardOpeningTime={250} // Wait slightly before scrolling for smooth transition
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View style={{ flex: 1 }}>
                    {children}
                </View>
            </TouchableWithoutFeedback>
        </KeyboardAwareScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
    },
});
