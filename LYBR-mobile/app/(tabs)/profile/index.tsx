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
  Calendar,
} from '../../../src/components/icons';
import { LogoMark } from '../../../src/components/ui/Logo';
import { Button } from '../../../src/components/ui/Button';

// Menu Item Component with StyleSheet
const MenuItem = ({ 
  icon, 
  label, 
  value, 
  onPress, 
  isLast = false 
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

const styles = StyleSheet.create({
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#FFFFFF',
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  menuIconContainer: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: `${colors.primary}10`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuLabel: {
    flex: 1,
    fontFamily: 'Satoshi-Medium',
    fontSize: 15,
    color: colors.dark,
    marginLeft: 12,
  },
  menuValue: {
    fontFamily: 'Satoshi-Medium',
    fontSize: 13,
    color: colors.muted,
    marginRight: 8,
  },
});

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('fr');

  // Fetch user's bookings to get stats
  const { data: bookingsData, isLoading: bookingsLoading } = useQuery({
    queryKey: ['user-bookings-stats'],
    queryFn: async () => {
      const response = await apiClient.get('/bookings', { params: { limit: 100 } });
      return response.data;
    },
  });

  // Fetch user's reviews to calculate average rating
  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['user-reviews-stats'],
    queryFn: async () => {
      const response = await apiClient.get('/reviews/my');
      return response.data;
    },
  });

  // Calculate stats from real data
  const confirmedBookings = bookingsData?.data?.filter((b: any) => 
    b.status === 'confirmed' || b.status === 'completed'
  )?.length ?? 0;
  
  const reviews = reviewsData ?? [];
  const averageRating = reviews.length > 0
    ? (reviews.reduce((sum: number, r: any) => sum + (r.rating || 0), 0) / reviews.length).toFixed(1)
    : '-';
  const totalReviews = reviews.length;

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data: { oldPassword: string; newPassword: string }) => {
      const response = await apiClient.post('/users/change-password', data);
      return response.data;
    },
    onSuccess: () => {
      RNAlert.alert('Succès', 'Votre mot de passe a été modifié');
      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.response?.data?.message ?? 'Échec de la modification');
    },
  });

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      RNAlert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }
    if (newPassword !== confirmPassword) {
      RNAlert.alert('Erreur', 'Les mots de passe ne correspondent pas');
      return;
    }
    if (newPassword.length < 6) {
      RNAlert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    changePasswordMutation.mutate({ oldPassword: currentPassword, newPassword });
  };

  const handleLogout = () => {
    RNAlert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Déconnexion', style: 'destructive', onPress: () => logout() },
      ]
    );
  };

  const handleEditProfile = () => {
    router.push('/(tabs)/profile/edit');
  };

  const getInitials = (name: string): string => {
    return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'host':
        return { label: 'Host', icon: <Headphones size={12} color="#FFFFFF" /> };
      case 'admin':
        return { label: 'Admin', icon: <Shield size={12} color="#FFFFFF" /> };
      default:
        return { label: 'Artiste', icon: <Star size={12} color="#FFFFFF" /> };
    }
  };

  const roleInfo = getRoleBadge(user?.role);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8F9FA' }} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header with Gradient */}
        <LinearGradient
          colors={[colors.dark, '#3D3580']}
          style={{
            paddingTop: 16,
            paddingBottom: 70,
            paddingHorizontal: 20,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          {/* Top Bar */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <LogoMark size={28} color="#FFFFFF" />
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16 }}>
              {roleInfo.icon}
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 11, color: '#FFFFFF', marginLeft: 5 }}>{roleInfo.label}</Text>
            </View>
          </View>

          {/* Avatar & Info */}
          <View style={{ alignItems: 'center' }}>
            <View style={{ position: 'relative', marginBottom: 14 }}>
              {user?.avatarUrl ? (
                <Image source={{ uri: user.avatarUrl }} style={{ width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)' }} />
              ) : (
                <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: `${colors.primary}35`, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)' }}>
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 32, color: '#FFFFFF' }}>{getInitials(user?.name ?? 'U')}</Text>
                </View>
              )}
              <Pressable onPress={handleEditProfile} style={{ position: 'absolute', bottom: -2, right: -2, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: colors.dark }}>
                <Pen size={12} color="#FFFFFF" />
              </Pressable>
            </View>
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 22, color: '#FFFFFF' }}>{user?.name ?? 'Utilisateur'}</Text>
            <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>{user?.email}</Text>
          </View>
        </LinearGradient>

        {/* Stats Cards */}
        <View style={{ flexDirection: 'row', paddingHorizontal: 20, marginTop: -45, gap: 10 }}>
          {/* Sessions */}
          <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: `${colors.primary}12`, justifyContent: 'center', alignItems: 'center', marginBottom: 6 }}>
              <Calendar size={16} color={colors.primary} />
            </View>
            {bookingsLoading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark }}>{confirmedBookings}</Text>
            )}
            <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 10, color: colors.muted, marginTop: 2 }}>Sessions</Text>
          </View>

          {/* Rating */}
          <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: `${colors.warning}12`, justifyContent: 'center', alignItems: 'center', marginBottom: 6 }}>
              <Star size={16} color={colors.warning} />
            </View>
            {reviewsLoading ? (
              <ActivityIndicator size="small" color={colors.warning} />
            ) : (
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark }}>{averageRating}</Text>
            )}
            <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 10, color: colors.muted, marginTop: 2 }}>Note moy.</Text>
          </View>

          {/* Reviews */}
          <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: `${colors.info}12`, justifyContent: 'center', alignItems: 'center', marginBottom: 6 }}>
              <Star size={16} color={colors.info} />
            </View>
            {reviewsLoading ? (
              <ActivityIndicator size="small" color={colors.info} />
            ) : (
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark }}>{totalReviews}</Text>
            )}
            <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 10, color: colors.muted, marginTop: 2 }}>Avis</Text>
          </View>
        </View>

        {/* Menu Sections */}
        <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
          {/* Account Section */}
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 11, color: colors.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginLeft: 4 }}>Compte</Text>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, overflow: 'hidden', marginBottom: 20 }}>
            <MenuItem 
              icon={<User size={16} color={colors.primary} />} 
              label="Modifier le profil" 
              onPress={handleEditProfile} 
            />
            <MenuItem 
              icon={<Lock size={16} color={colors.primary} />} 
              label="Mot de passe" 
              onPress={() => setShowPasswordModal(true)} 
            />
            <MenuItem 
              icon={<Bell size={16} color={colors.primary} />} 
              label="Notifications" 
              onPress={() => router.push('/(tabs)/notifications')} 
              isLast 
            />
          </View>

          {/* Preferences Section */}
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 11, color: colors.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginLeft: 4 }}>Préférences</Text>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, overflow: 'hidden', marginBottom: 20 }}>
            <MenuItem 
              icon={<Globe size={16} color={colors.primary} />} 
              label="Langue" 
              value="🇫🇷 FR"
              onPress={() => setShowLanguageModal(true)} 
              isLast 
            />
          </View>

          {/* Support Section */}
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 11, color: colors.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginLeft: 4 }}>Aide</Text>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, overflow: 'hidden', marginBottom: 20 }}>
            <MenuItem 
              icon={<CircleQuestion size={16} color={colors.primary} />} 
              label="Aide & FAQ" 
              onPress={() => RNAlert.alert('Aide', 'Contactez-nous à support@lybr.app')} 
              isLast 
            />
          </View>

          {/* Logout Button */}
          <Pressable onPress={handleLogout} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: `${colors.error}25` }}>
            <RightFromBracket size={16} color={colors.error} />
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 15, color: colors.error, marginLeft: 10 }}>Déconnexion</Text>
          </Pressable>

          {/* Footer */}
          <View style={{ alignItems: 'center', marginTop: 32, marginBottom: 100 }}>
            <LogoMark size={24} color={`${colors.muted}50`} />
            <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 11, color: `${colors.muted}70`, marginTop: 6 }}>LYBR v1.1.0</Text>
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

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: 16, paddingBottom: 12 }}
              >
                <View>
                  <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginBottom: 8 }}>Mot de passe actuel</Text>
                  <TextInput value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry placeholder="••••••••" placeholderTextColor={colors.muted} style={{ backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontFamily: 'Satoshi-Regular', fontSize: 16, color: colors.dark }} />
                </View>

                <View>
                  <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginBottom: 8 }}>Nouveau mot de passe</Text>
                  <TextInput value={newPassword} onChangeText={setNewPassword} secureTextEntry placeholder="••••••••" placeholderTextColor={colors.muted} style={{ backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontFamily: 'Satoshi-Regular', fontSize: 16, color: colors.dark }} />
                </View>

                <View>
                  <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginBottom: 8 }}>Confirmer le mot de passe</Text>
                  <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder="••••••••" placeholderTextColor={colors.muted} style={{ backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontFamily: 'Satoshi-Regular', fontSize: 16, color: colors.dark }} />
                </View>

                <Button
                  variant="accent"
                  size="lg"
                  fullWidth
                  loading={changePasswordMutation.isPending}
                  disabled={changePasswordMutation.isPending}
                  onPress={handleChangePassword}
                  style={{ marginTop: 8, marginBottom: 20, borderRadius: 14 }}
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

            <Pressable onPress={() => { setSelectedLanguage('fr'); setShowLanguageModal(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: selectedLanguage === 'fr' ? `${colors.primary}08` : '#F5F5F5', borderRadius: 12, marginBottom: 12, borderWidth: 2, borderColor: selectedLanguage === 'fr' ? colors.primary : 'transparent' }}>
              <Text style={{ fontSize: 26, marginRight: 12 }}>🇫🇷</Text>
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 16, color: colors.dark, flex: 1 }}>Français</Text>
              {selectedLanguage === 'fr' && <Check size={20} color={colors.primary} />}
            </Pressable>

            <Pressable onPress={() => { setSelectedLanguage('en'); setShowLanguageModal(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: selectedLanguage === 'en' ? `${colors.primary}08` : '#F5F5F5', borderRadius: 12, marginBottom: 20, borderWidth: 2, borderColor: selectedLanguage === 'en' ? colors.primary : 'transparent' }}>
              <Text style={{ fontSize: 26, marginRight: 12 }}>🇬🇧</Text>
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 16, color: colors.dark, flex: 1 }}>English</Text>
              {selectedLanguage === 'en' && <Check size={20} color={colors.primary} />}
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
