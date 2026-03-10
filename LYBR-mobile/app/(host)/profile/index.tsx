import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert as RNAlert,
  Image,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../../src/stores/authStore';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import {
  ChevronRight,
  User,
  Lock,
  Globe,
  CircleQuestion,
  RightFromBracket,
  Bell,
  Star,
  Xmark,
  Check,
  Pen,
  Shield,
  Headphones,
  Building,
  Wallet,
  TrendUp,
  Bank,
} from '../../../src/components/icons';
import { LogoMark } from '../../../src/components/ui/Logo';
import { Button } from '../../../src/components/ui/Button';

const MenuItem = ({
  icon,
  label,
  value,
  onPress,
  isLast = false,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onPress: () => void;
  isLast?: boolean;
}) => (
  <Pressable onPress={onPress} style={[styles.menuItem, !isLast && styles.menuItemBorder]}>
    <View style={styles.menuIconContainer}>{icon}</View>
    <Text style={styles.menuLabel}>{label}</Text>
    {value && <Text style={styles.menuValue}>{value}</Text>}
    <ChevronRight size={16} color={colors.muted} />
  </Pressable>
);

export default function HostProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('fr');

  // Fetch profile with stats from single endpoint
  const { data: profileData } = useQuery({
    queryKey: ['host-profile-stats'],
    queryFn: async () => {
      const response = await apiClient.get('/users/profile');
      return response.data;
    },
  });

  // Fetch earnings (separate endpoint — host-specific)
  const { data: earningsData } = useQuery({
    queryKey: ['host-earnings-summary'],
    queryFn: async () => {
      const response = await apiClient.get('/payouts/earnings');
      return response.data;
    },
    retry: 1,
  });

  const stats = profileData?.stats;
  const studiosCount = stats?.studiosCount ?? 0;
  const bookingsCount = stats?.bookingsCount ?? 0;
  const totalEarnings = earningsData?.totalEarnings ?? null;

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { oldPassword: string; newPassword: string }) => {
      await apiClient.post('/users/change-password', data);
    },
    onSuccess: () => {
      RNAlert.alert('Succès', 'Mot de passe modifié');
      setShowPasswordModal(false);
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message;
      RNAlert.alert('Erreur', Array.isArray(msg) ? msg[0] : (msg ?? 'Échec de la modification'));
    },
  });

  // Password strength rules
  const passwordRules = [
    { label: '8 caractères minimum', met: newPassword.length >= 8 },
    { label: '1 majuscule', met: /[A-Z]/.test(newPassword) },
    { label: '1 chiffre', met: /\d/.test(newPassword) },
    { label: '1 caractère spécial', met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword) },
  ];
  const allRulesMet = passwordRules.every((r) => r.met);
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0;

  const handleChangePassword = () => {
    if (!currentPassword) {
      RNAlert.alert('Erreur', 'Veuillez entrer votre mot de passe actuel');
      return;
    }
    if (!allRulesMet) {
      RNAlert.alert('Erreur', 'Le mot de passe ne respecte pas tous les critères');
      return;
    }
    if (!passwordsMatch) {
      RNAlert.alert('Erreur', 'Les mots de passe ne correspondent pas');
      return;
    }
    changePasswordMutation.mutate({ oldPassword: currentPassword, newPassword });
  };

  const handleLogout = () => {
    RNAlert.alert('Déconnexion', 'Êtes-vous sûr de vouloir vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnexion', style: 'destructive', onPress: () => { logout(); router.replace('/(auth)/login'); } },
    ]);
  };

  const getInitials = (name: string) =>
    name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8F9FA' }} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header Gradient */}
        <LinearGradient
          colors={[colors.dark, '#3D3580']}
          style={{ paddingTop: 16, paddingBottom: 70, paddingHorizontal: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <LogoMark size={28} color="#FFFFFF" />
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16 }}>
              <Building size={12} color="#FFFFFF" />
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 11, color: '#FFFFFF', marginLeft: 5 }}>Host</Text>
            </View>
          </View>

          <View style={{ alignItems: 'center' }}>
            <View style={{ position: 'relative', marginBottom: 14 }}>
              {user?.avatarUrl ? (
                <Image source={{ uri: user.avatarUrl }} style={{ width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)' }} />
              ) : (
                <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: `${colors.accent}35`, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)' }}>
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 32, color: '#FFFFFF' }}>{getInitials(user?.name ?? 'H')}</Text>
                </View>
              )}
              <Pressable
                onPress={() => router.push('/(host)/profile/edit')}
                style={{ position: 'absolute', bottom: -2, right: -2, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: colors.dark }}
              >
                <Pen size={12} color="#FFFFFF" />
              </Pressable>
            </View>
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 22, color: '#FFFFFF' }}>{user?.name ?? 'Host'}</Text>
            <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>{user?.email}</Text>
          </View>
        </LinearGradient>

        {/* Stats Cards */}
        {/* gap: 10 replaced with marginLeft: 10 on 2nd and 3rd children */}
        <View style={{ flexDirection: 'row', paddingHorizontal: 20, marginTop: -45 }}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: `${colors.primary}12` }]}>
              <Building size={16} color={colors.primary} />
            </View>
            <Text style={styles.statValue}>{studiosCount}</Text>
            <Text style={styles.statLabel}>Studios</Text>
          </View>

          <View style={[styles.statCard, { marginLeft: 10 }]}>
            <View style={[styles.statIcon, { backgroundColor: `${colors.success}12` }]}>
              <TrendUp size={16} color={colors.success} />
            </View>
            {totalEarnings != null ? (
              <Text style={styles.statValue}>€{Number(totalEarnings).toFixed(0)}</Text>
            ) : (
              <Text style={styles.statValue}>-</Text>
            )}
            <Text style={styles.statLabel}>Gains</Text>
          </View>

          <View style={[styles.statCard, { marginLeft: 10 }]}>
            <View style={[styles.statIcon, { backgroundColor: `${colors.info}12` }]}>
              <Star size={16} color={colors.info} />
            </View>
            <Text style={styles.statValue}>{bookingsCount}</Text>
            <Text style={styles.statLabel}>Réservations</Text>
          </View>
        </View>

        {/* Menu Sections */}
        <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
          {/* Studio Management */}
          <Text style={styles.sectionTitle}>Gestion</Text>
          <View style={styles.menuGroup}>
            <MenuItem
              icon={<Building size={16} color={colors.primary} />}
              label="Mes Studios"
              onPress={() => router.push('/(host)/my-studios')}
            />
            <MenuItem
              icon={<Wallet size={16} color={colors.primary} />}
              label="Revenus & Virements"
              onPress={() => RNAlert.alert('Revenus', 'Consultez vos revenus et demandez un virement depuis la version web de LYBR.')}
              isLast
            />
          </View>

          {/* Account */}
          <Text style={styles.sectionTitle}>Compte</Text>
          <View style={styles.menuGroup}>
            <MenuItem
              icon={<User size={16} color={colors.primary} />}
              label="Modifier le profil"
              onPress={() => router.push('/(host)/profile/edit')}
            />
            <MenuItem
              icon={<Lock size={16} color={colors.primary} />}
              label="Mot de passe"
              onPress={() => setShowPasswordModal(true)}
            />
            <MenuItem
              icon={<Bell size={16} color={colors.primary} />}
              label="Notifications"
              onPress={() => router.push('/(host)/notifications')}
              isLast
            />
          </View>

          {/* Preferences */}
          <Text style={styles.sectionTitle}>Préférences</Text>
          <View style={styles.menuGroup}>
            <MenuItem
              icon={<Globe size={16} color={colors.primary} />}
              label="Langue"
              value="🇫🇷 FR"
              onPress={() => setShowLanguageModal(true)}
              isLast
            />
          </View>

          {/* Support */}
          <Text style={styles.sectionTitle}>Aide</Text>
          <View style={[styles.menuGroup, { marginBottom: 20 }]}>
            <MenuItem
              icon={<CircleQuestion size={16} color={colors.primary} />}
              label="Aide & FAQ"
              onPress={() => RNAlert.alert('Aide', 'Contactez-nous à support@lybr.app')}
              isLast
            />
          </View>

          {/* Logout */}
          <Pressable
            onPress={handleLogout}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: `${colors.error}25` }}
          >
            <RightFromBracket size={16} color={colors.error} />
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.error, marginLeft: 10 }}>Déconnexion</Text>
          </Pressable>

          <View style={{ alignItems: 'center', marginTop: 32, marginBottom: 110 }}>
            <LogoMark size={24} color={`${colors.muted}50`} />
            <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 11, color: `${colors.muted}70`, marginTop: 6 }}>LYBR Host v1.1.0</Text>
          </View>
        </View>
      </ScrollView>

      {/* Password Modal */}
      <Modal visible={showPasswordModal} animationType="slide" transparent onRequestClose={() => setShowPasswordModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' }}>
              <View style={{ width: 40, height: 4, backgroundColor: '#E0E0E0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark }}>Changer le mot de passe</Text>
                <Pressable onPress={() => setShowPasswordModal(false)} style={{ padding: 8 }}>
                  <Xmark size={22} color={colors.muted} />
                </Pressable>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 12 }}>
                <View>
                  <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginBottom: 8 }}>Mot de passe actuel</Text>
                  <TextInput value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry placeholder="••••••••" placeholderTextColor={colors.muted} style={{ backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontFamily: 'Satoshi-Medium', fontSize: 16, color: colors.dark }} />
                </View>
                <View style={{ marginTop: 16 }}>
                  <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginBottom: 8 }}>Nouveau mot de passe</Text>
                  <TextInput value={newPassword} onChangeText={setNewPassword} secureTextEntry placeholder="••••••••" placeholderTextColor={colors.muted} style={{ backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontFamily: 'Satoshi-Medium', fontSize: 16, color: colors.dark }} />
                  {newPassword.length > 0 && (
                    <View style={{ marginTop: 10 }}>
                      {passwordRules.map((rule) => (
                        <View key={rule.label} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                          {rule.met ? (
                            <Check size={14} color={colors.success} />
                          ) : (
                            <Xmark size={14} color={colors.error} />
                          )}
                          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: rule.met ? colors.success : colors.error, marginLeft: 6 }}>{rule.label}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
                <View style={{ marginTop: 16 }}>
                  <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginBottom: 8 }}>Confirmer le mot de passe</Text>
                  <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder="••••••••" placeholderTextColor={colors.muted} style={{ backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontFamily: 'Satoshi-Medium', fontSize: 16, color: colors.dark }} />
                  {confirmPassword.length > 0 && !passwordsMatch && (
                    <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 12, color: colors.error, marginTop: 4 }}>Les mots de passe ne correspondent pas</Text>
                  )}
                </View>
                <Button
                  variant="accent"
                  size="lg"
                  fullWidth
                  loading={changePasswordMutation.isPending}
                  disabled={changePasswordMutation.isPending || !allRulesMet || !passwordsMatch || !currentPassword}
                  onPress={handleChangePassword}
                  style={{ marginTop: 24, marginBottom: 20, borderRadius: 14 }}
                >
                  Modifier
                </Button>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Language Modal */}
      <Modal visible={showLanguageModal} animationType="slide" transparent onRequestClose={() => setShowLanguageModal(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
            <View style={{ width: 40, height: 4, backgroundColor: '#E0E0E0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark }}>Langue</Text>
              <Pressable onPress={() => setShowLanguageModal(false)} style={{ padding: 8 }}>
                <Xmark size={22} color={colors.muted} />
              </Pressable>
            </View>
            {[{ code: 'fr', flag: '🇫🇷', label: 'Français' }, { code: 'en', flag: '🇬🇧', label: 'English' }].map((lang) => (
              <Pressable
                key={lang.code}
                onPress={() => { setSelectedLanguage(lang.code); setShowLanguageModal(false); }}
                style={{ flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: selectedLanguage === lang.code ? `${colors.accent}08` : '#F5F5F5', borderRadius: 12, marginBottom: 12, borderWidth: 2, borderColor: selectedLanguage === lang.code ? colors.accent : 'transparent' }}
              >
                <Text style={{ fontSize: 26, marginRight: 12 }}>{lang.flag}</Text>
                <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 16, color: colors.dark, flex: 1 }}>{lang.label}</Text>
                {selectedLanguage === lang.code && <Check size={20} color={colors.accent} />}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  statIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  statValue: { fontFamily: 'Satoshi-Bold', fontSize: 17, color: colors.dark },
  statLabel: { fontFamily: 'Satoshi-Medium', fontSize: 10, color: colors.muted, marginTop: 2, textAlign: 'center' },
  sectionTitle: { fontFamily: 'Satoshi-Bold', fontSize: 11, color: colors.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginLeft: 4 },
  menuGroup: { backgroundColor: '#FFFFFF', borderRadius: 14, overflow: 'hidden', marginBottom: 20 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: '#FFFFFF' },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  menuIconContainer: { width: 34, height: 34, borderRadius: 10, backgroundColor: `${colors.primary}10`, justifyContent: 'center', alignItems: 'center' },
  menuLabel: { flex: 1, fontFamily: 'Satoshi-Medium', fontSize: 15, color: colors.dark, marginLeft: 12 },
  menuValue: { fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.muted, marginRight: 8 },
});
