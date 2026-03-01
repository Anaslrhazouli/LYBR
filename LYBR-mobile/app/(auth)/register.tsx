import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Image,
  ScrollView,
  Alert as RNAlert,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../../src/components/ui';
import { apiClient } from '../../src/services/api/client';
import { Microphone, MixerSliders, Check } from '../../src/components/icons';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faArrowLeft, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { colors } from '../../src/theme/colors';
import type { AuthResponse } from '../../src/types/api';

/* ─── Password rules ─── */
const PASSWORD_RULES = [
  { key: 'minLength', test: (p: string) => p.length >= 8, label: '8 caractères minimum' },
  { key: 'uppercase', test: (p: string) => /[A-Z]/.test(p), label: '1 lettre majuscule' },
  { key: 'number', test: (p: string) => /\d/.test(p), label: '1 chiffre' },
  { key: 'special', test: (p: string) => /[^A-Za-z0-9]/.test(p), label: '1 caractère spécial' },
];

const isPasswordStrong = (p: string) => PASSWORD_RULES.every((r) => r.test(p));

/* ─── Schema ─── */
const registerSchema = z
  .object({
    name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
    email: z.string().email('Veuillez entrer un email valide'),
    phone: z.string().min(6, 'Numéro de téléphone requis'),
    password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
    confirmPassword: z.string(),
  })
  .refine((d) => isPasswordStrong(d.password), {
    message: 'Le mot de passe ne respecte pas toutes les règles',
    path: ['password'],
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

/* ─── Role options ─── */
const ROLES = [
  {
    value: 'artist' as const,
    Icon: Microphone,
    title: 'Je cherche un studio',
    desc: 'Réservez des sessions studio',
  },
  {
    value: 'host' as const,
    Icon: MixerSliders,
    title: "J'ai un studio",
    desc: 'Mettez votre studio en ligne',
  },
];

export default function RegisterScreen() {
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [role, setRole] = useState<'artist' | 'host' | ''>('');

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const passwordValue = watch('password');

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterFormData) => {
      const response = await apiClient.post<AuthResponse>('/auth/register', {
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role,
      });
      return response.data;
    },
    onSuccess: () => {
      RNAlert.alert('Compte créé avec succès !', 'Vous pouvez maintenant vous connecter.', [
        { text: 'OK', onPress: () => router.replace('/(auth)/login') },
      ]);
    },
    onError: (err: any) => {
      const message =
        err.response?.data?.message || 'Inscription échouée. Veuillez réessayer.';
      setError(Array.isArray(message) ? message[0] : message);
    },
  });

  const onSubmit = (data: RegisterFormData) => {
    if (!role) {
      setError('Veuillez sélectionner votre profil');
      return;
    }
    setError(null);
    registerMutation.mutate(data);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <FontAwesomeIcon icon={faArrowLeft} size={20} color={colors.dark} />
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Créer un compte</Text>
          <Text style={styles.subtitle}>Rejoignez Lybr et réservez votre premier studio</Text>
        </View>

        {/* ── Role Selector ── */}
        <View style={styles.roleSection}>
          <Text style={styles.roleLabel}>Vous êtes</Text>
          <View style={styles.roleRow}>
            {ROLES.map((r) => {
              const selected = role === r.value;
              return (
                <TouchableOpacity
                  key={r.value}
                  activeOpacity={0.7}
                  onPress={() => setRole(r.value)}
                  style={[styles.roleCard, selected && styles.roleCardSelected]}
                >
                  <View style={[styles.roleIconWrap, selected && styles.roleIconWrapSelected]}>
                    <r.Icon size={20} color={selected ? '#fff' : colors.dark} />
                  </View>
                  <View style={styles.roleTextWrap}>
                    <Text style={[styles.roleTitle, selected && styles.roleTitleSelected]}>
                      {r.title}
                    </Text>
                    <Text style={styles.roleDesc}>{r.desc}</Text>
                  </View>
                  {selected && (
                    <View style={styles.roleCheck}>
                      <Check size={10} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Form ── */}
        <View style={styles.form}>
          {error && <Alert variant="error" message={error} style={styles.alert} />}

          {/* Name + Phone row */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.label}>Nom complet</Text>
              <Controller
                control={control}
                name="name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrapper, errors.name && styles.inputError]}>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Ada Lovelace"
                      placeholderTextColor="#9CA3AF"
                      autoCapitalize="words"
                      autoComplete="name"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                    />
                  </View>
                )}
              />
              {errors.name && <Text style={styles.errorText}>{errors.name.message}</Text>}
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Téléphone</Text>
              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View style={[styles.inputWrapper, errors.phone && styles.inputError]}>
                    <TextInput
                      style={styles.textInput}
                      placeholder="06 12 34 56 78"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="phone-pad"
                      autoComplete="tel"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                    />
                  </View>
                )}
              />
              {errors.phone && <Text style={styles.errorText}>{errors.phone.message}</Text>}
            </View>
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>E-mail</Text>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="you@example.com"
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
            {errors.email && <Text style={styles.errorText}>{errors.email.message}</Text>}
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Mot de passe</Text>
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="••••••••"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showPassword}
                    autoComplete="new-password"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                  />
                  <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(!showPassword)}>
                    <FontAwesomeIcon icon={showPassword ? faEye : faEyeSlash} size={18} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>
              )}
            />
            {errors.password && <Text style={styles.errorText}>{errors.password.message}</Text>}

            {/* Password strength checklist */}
            {passwordValue.length > 0 && (
              <View style={styles.checklist}>
                {PASSWORD_RULES.map((rule) => {
                  const pass = rule.test(passwordValue);
                  return (
                    <View key={rule.key} style={styles.checkRow}>
                      <View style={[styles.checkDot, pass ? styles.checkDotPass : styles.checkDotFail]}>
                        {pass && <Check size={8} color="#fff" />}
                      </View>
                      <Text style={[styles.checkLabel, pass && styles.checkLabelPass]}>
                        {rule.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Confirm password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirmer le mot de passe</Text>
            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <View style={[styles.inputWrapper, errors.confirmPassword && styles.inputError]}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="••••••••"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showConfirm}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                  />
                  <TouchableOpacity style={styles.eyeButton} onPress={() => setShowConfirm(!showConfirm)}>
                    <FontAwesomeIcon icon={showConfirm ? faEye : faEyeSlash} size={18} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>
              )}
            />
            {errors.confirmPassword && (
              <Text style={styles.errorText}>{errors.confirmPassword.message}</Text>
            )}
          </View>

          {/* Register button */}
          <TouchableOpacity
            style={[styles.primaryButton, (!role || registerMutation.isPending) && styles.primaryButtonDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={registerMutation.isPending}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>
              {registerMutation.isPending ? 'Création...' : 'Créer un compte'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bottom */}
        <View style={styles.bottomSection}>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Ou connectez-vous avec</Text>
            <View style={styles.dividerLine} />
          </View>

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
                source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg' }}
                style={styles.socialIcon}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.linkContainer}>
            <Text style={styles.linkText}>Vous avez déjà un compte ? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={styles.linkAction}>Connectez-vous</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  backButton: {
    marginTop: 8,
    marginBottom: 16,
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 26,
    color: colors.dark,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
  },

  /* ── Role selector ── */
  roleSection: {
    marginBottom: 20,
  },
  roleLabel: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 11,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  roleRow: {
    flexDirection: 'row',
  },
  roleCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#fff',
    marginRight: 10,
  },
  roleCardSelected: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}08`,
  },
  roleIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  roleIconWrapSelected: {
    backgroundColor: colors.primary,
  },
  roleTextWrap: {
    flex: 1,
  },
  roleTitle: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 13,
    color: colors.dark,
  },
  roleTitleSelected: {
    color: colors.dark,
  },
  roleDesc: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 10,
    color: colors.muted,
    marginTop: 1,
  },
  roleCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* ── Form ── */
  form: {
    marginBottom: 20,
  },
  alert: {
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.dark,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  inputError: {
    borderColor: colors.error,
  },
  textInput: {
    flex: 1,
    fontFamily: 'Satoshi-Regular',
    fontSize: 15,
    color: colors.dark,
    paddingVertical: 14,
  },
  eyeButton: {
    padding: 4,
  },
  errorText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.error,
    marginTop: 4,
  },

  /* ── Password checklist ── */
  checklist: {
    marginTop: 10,
    paddingHorizontal: 2,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkDotPass: {
    backgroundColor: colors.success,
  },
  checkDotFail: {
    backgroundColor: colors.border,
  },
  checkLabel: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: colors.muted,
  },
  checkLabelPass: {
    color: colors.success,
  },

  /* ── Button ── */
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 16,
    color: '#FFFFFF',
  },

  /* ── Bottom ── */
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
    backgroundColor: colors.border,
  },
  dividerText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 12,
    color: '#9CA3AF',
    paddingHorizontal: 16,
  },
  socialButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  socialButton: {
    width: 60,
    height: 60,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 10,
  },
  socialIcon: {
    width: 26,
    height: 26,
  },
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  linkText: {
    fontFamily: 'Satoshi-Regular',
    fontSize: 14,
    color: colors.muted,
  },
  linkAction: {
    fontFamily: 'Satoshi-Bold',
    fontSize: 14,
    color: colors.accent,
    textDecorationLine: 'underline',
  },
});
