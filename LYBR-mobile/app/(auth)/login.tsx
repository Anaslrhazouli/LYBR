import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Image,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../../src/components/ui';
import { apiClient } from '../../src/services/api/client';
import { useAuthStore } from '../../src/stores/authStore';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faEye, faEyeSlash, faCheck } from '@fortawesome/free-solid-svg-icons';
import type { AuthResponse } from '../../src/types/api';

const ACCENT_COLOR = '#29335C';

const loginSchema = z.object({
  email: z.string().email('Veuillez entrer un email valide'),
  password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const { login } = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginFormData) => {
      const response = await apiClient.post<AuthResponse>('/auth/login', data);
      return response.data;
    },
    onSuccess: async (data) => {
      await login(data.accessToken, data.user);
      if (data.user.role === 'host') {
        router.replace('/(host)/my-studios');
      } else {
        router.replace('/(tabs)/discover');
      }
    },
    onError: (err: any) => {
      const raw = err.response?.data?.message;
      const code = Array.isArray(raw) ? raw[0] : (raw ?? '');
      let message: string;
      if (code === 'INVALID_CREDENTIALS' || err.response?.status === 401) {
        message = 'Email ou mot de passe incorrect. Veuillez vérifier vos identifiants.';
      } else if (err.response?.status === 429) {
        message = 'Trop de tentatives. Veuillez réessayer dans quelques minutes.';
      } else if (!err.response) {
        message = 'Impossible de se connecter au serveur. Vérifiez votre connexion internet.';
      } else {
        message = 'Connexion échouée. Veuillez réessayer.';
      }
      setError(message);
    },
  });

  const onSubmit = (data: LoginFormData) => {
    setError(null);
    loginMutation.mutate(data);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Connectez-vous</Text>
            <Text style={styles.subtitle}>
              Accédez à votre compte et réservez votre studio
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {error && (
              <Alert variant="error" message={error} style={styles.alert} />
            )}

            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Adresse e-mail</Text>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Entrez votre adresse e-mail"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                    />
                  </View>
                )}
              />
              {errors.email && (
                <Text style={styles.errorText}>{errors.email.message}</Text>
              )}
            </View>

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mot de passe</Text>
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Entrez votre mot de passe"
                      placeholderTextColor="#9CA3AF"
                      secureTextEntry={!showPassword}
                      autoComplete="password"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                    />
                    <TouchableOpacity
                      style={styles.eyeButton}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <FontAwesomeIcon
                        icon={showPassword ? faEye : faEyeSlash}
                        size={20}
                        color="#9CA3AF"
                      />
                    </TouchableOpacity>
                  </View>
                )}
              />
              {errors.password && (
                <Text style={styles.errorText}>{errors.password.message}</Text>
              )}
            </View>

            {/* Remember Me & Forgot Password */}
            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.rememberMe}
                onPress={() => setRememberMe(!rememberMe)}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && (
                    <FontAwesomeIcon icon={faCheck} size={12} color="#FFF" />
                  )}
                </View>
                <Text style={styles.rememberMeText}>Me souvenir</Text>
              </TouchableOpacity>

              <TouchableOpacity>
                <Text style={styles.forgotPassword}>Mot de passe oublié</Text>
              </TouchableOpacity>
            </View>

            {/* Login Button */}
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleSubmit(onSubmit)}
              disabled={loginMutation.isPending}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>
                {loginMutation.isPending ? 'Connexion...' : 'Se connecter'}
              </Text>
            </TouchableOpacity>

            {/* Register Link */}
            <View style={styles.linkContainer}>
              <Text style={styles.linkText}>Vous n'avez pas de compte ? </Text>
              <Link href="/(auth)/register" asChild>
                <TouchableOpacity>
                  <Text style={styles.linkAction}>Inscrivez-vous</Text>
                </TouchableOpacity>
              </Link>
            </View>

            {/* Guest Mode */}
            <TouchableOpacity
              style={styles.guestButton}
              onPress={() => router.replace('/(tabs)/discover')}
              activeOpacity={0.7}
            >
              <Text style={styles.guestButtonText}>Explorer sans compte</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Section */}
          <View style={styles.bottomSection}>
            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Ou connectez-vous avec</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Buttons */}
            <View style={styles.socialButtons}>
              <TouchableOpacity style={styles.socialButton}>
                <Image
                  source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/500px-Google_%22G%22_logo.svg.png' }}
                  style={styles.socialIcon}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton}>
                <Image
                  source={{ uri: 'https://images.seeklogo.com/logo-png/27/2/apple-logo-png_seeklogo-272825.png' }}
                  style={styles.socialIcon}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton}>
                <Image
                  source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Facebook_logo_%28square%29.png/500px-Facebook_logo_%28square%29.png' }}
                  style={styles.socialIcon}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>

            {/* Terms */}
            <Text style={styles.terms}>
              En vous inscrivant, vous acceptez nos{' '}
              <Text style={styles.termsLink}>Conditions générales</Text> et{' '}
              <Text style={styles.termsLink}>Conditions d'utilisation</Text>
            </Text>
          </View>
        </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 24,
  },
  title: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 28,
    color: '#000',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  form: {
    flex: 1,
  },
  alert: {
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#000',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
  },
  inputError: {
    borderColor: '#EF4444',
  },
  textInput: {
    flex: 1,
    fontFamily: 'Satoshi-Medium',
    fontSize: 16,
    color: '#000',
    paddingVertical: 16,
  },
  eyeButton: {
    padding: 4,
  },
  errorText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: '#EF4444',
    marginTop: 6,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  rememberMe: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: ACCENT_COLOR,
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: ACCENT_COLOR,
  },
  rememberMeText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#6B7280',
  },
  forgotPassword: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#EF4444',
  },
  primaryButton: {
    backgroundColor: ACCENT_COLOR,
    borderRadius: 16,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  primaryButtonText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#FFFFFF',
  },
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  linkText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#6B7280',
  },
  linkAction: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: ACCENT_COLOR,
    textDecorationLine: 'underline',
  },
  guestButton: {
    alignItems: 'center',
    marginTop: 12,
  },
  guestButtonText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 14,
    color: '#9CA3AF',
    textDecorationLine: 'underline',
  },
  bottomSection: {
    paddingBottom: 24,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: '#9CA3AF',
    paddingHorizontal: 16,
  },
  socialButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 20,
  },
  socialButton: {
    width: 64,
    height: 64,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  socialIcon: {
    width: 28,
    height: 28,
  },
  terms: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    fontFamily: 'Satoshi-Medium',
    color: ACCENT_COLOR,
  },
});
