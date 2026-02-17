import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert as RNAlert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { apiClient } from '../../../src/services/api/client';
import { useAuthStore } from '../../../src/stores/authStore';
import { colors } from '../../../src/theme';
import { Input } from '../../../src/components/ui/Input';
import { Button } from '../../../src/components/ui/Button';
import { Alert } from '../../../src/components/ui/Alert';
import { Avatar } from '../../../src/components/ui/Avatar';
import { ArrowLeft, Camera } from '../../../src/components/icons';
import type { User } from '../../../src/types';
import { supabase } from '../../../src/services/supabase/client';

const AVATARS_BUCKET = process.env.EXPO_PUBLIC_SUPABASE_AVATARS_BUCKET ?? 'avatars';

// Profile form schema
const profileSchema = z.object({
  name: z
    .string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(50, 'Le nom ne doit pas dépasser 50 caractères'),
  email: z
    .string()
    .email('Veuillez entrer un email valide'),
  phone: z
    .string()
    .regex(/^(\+33|0)[1-9](\d{2}){4}$/, 'Veuillez entrer un numéro français valide')
    .optional()
    .or(z.literal('')),
  bio: z.string().max(500, 'La bio ne doit pas dépasser 500 caractères').optional().or(z.literal('')),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function EditProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuthStore();
  const [apiError, setApiError] = useState<string | null>(null);

  const avatarUploadMutation = useMutation({
    mutationFn: async (source: 'camera' | 'library') => {
      if (!user?.id) {
        throw new Error('Utilisateur non authentifié');
      }

      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          throw new Error('Permission caméra refusée');
        }
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          throw new Error('Permission galerie refusée');
        }
      }

      const pickerResult =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: true,
              aspect: [1, 1],
              quality: 1,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: true,
              aspect: [1, 1],
              quality: 1,
            });

      if (pickerResult.canceled || !pickerResult.assets[0]?.uri) {
        return;
      }

      const optimized = await ImageManipulator.manipulateAsync(
        pickerResult.assets[0].uri,
        [{ resize: { width: 1200 } }],
        {
          compress: 0.82,
          format: ImageManipulator.SaveFormat.JPEG,
        },
      );

      // Read file as base64 (React Native compatible)
      const base64 = await readAsStringAsync(optimized.uri, {
        encoding: 'base64',
      });

      const objectPath = `public/${user.id}/avatar-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from(AVATARS_BUCKET)
        .upload(objectPath, decode(base64), {
          upsert: true,
          contentType: 'image/jpeg',
          cacheControl: '3600',
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data } = supabase.storage.from(AVATARS_BUCKET).getPublicUrl(objectPath);
      const avatarUrl = data.publicUrl;

      await apiClient.put(`/users/${user.id}/avatar`, { avatarUrl });
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error: any) => {
      RNAlert.alert('Erreur', error.message ?? 'Échec de mise à jour de la photo');
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      bio: user?.bio ?? '',
    },
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      const response = await apiClient.patch<User>('/users/profile', data);
      return response.data;
    },
    onSuccess: async () => {
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['user'] });
      RNAlert.alert('Succès', 'Votre profil a été mis à jour', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'Échec de la mise à jour du profil';
      setApiError(message);
    },
  });

  const onSubmit = (data: ProfileFormData) => {
    setApiError(null);
    updateProfileMutation.mutate({
      ...data,
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone?.trim() || undefined,
      bio: data.bio?.trim() || '',
    });
  };

  const handleChangeAvatar = () => {
    RNAlert.alert(
      'Changer la photo',
      'Choisissez une option',
      [
        {
          text: 'Prendre une photo',
          onPress: () => avatarUploadMutation.mutate('camera'),
        },
        {
          text: 'Galerie',
          onPress: () => avatarUploadMutation.mutate('library'),
        },
        { text: 'Annuler', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingVertical: 16,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}
        >
          <Pressable onPress={() => router.back()} style={{ padding: 4, marginLeft: -4 }}>
            <ArrowLeft size={24} color={colors.dark} />
          </Pressable>
          <Text
            style={{
              flex: 1,
              fontFamily: 'Satoshi-Bold',
              fontSize: 18,
              color: colors.dark,
              textAlign: 'center',
            }}
          >
            Modifier le profil
          </Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 24 }}
        >
          {/* Avatar */}
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            <Pressable onPress={handleChangeAvatar}>
              <Avatar name={user?.name ?? 'User'} src={user?.avatarUrl} size="xl" />
              <View
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.primary,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderWidth: 3,
                  borderColor: colors.background,
                }}
              >
                <Camera size={20} color={colors.surface} />
              </View>
            </Pressable>
            <Pressable onPress={handleChangeAvatar} style={{ marginTop: 12 }}>
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.primary }}>
                {avatarUploadMutation.isPending ? 'Upload...' : 'Changer la photo'}
              </Text>
            </Pressable>
          </View>

          {/* Error Alert */}
          {apiError && (
            <Alert
              variant="error"
              title="Erreur"
              message={apiError}
              style={{ marginBottom: 24 }}
            />
          )}

          {/* Form */}
          <View style={{ gap: 20 }}>
            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Nom"
                  placeholder="Entrez votre nom"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.name?.message}
                  autoCapitalize="words"
                  autoComplete="name"
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Email"
                  placeholder="votre@email.com"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              )}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Téléphone"
                  placeholder="+33 6 12 34 56 78"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.phone?.message}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  hint="Optionnel - format français"
                />
              )}
            />

            <Controller
              control={control}
              name="bio"
              render={({ field: { onChange, onBlur, value } }) => (
                <View>
                  <Text
                    style={{
                      fontFamily: 'Satoshi-Medium',
                      fontSize: 14,
                      color: colors.dark,
                      marginBottom: 8,
                    }}
                  >
                    Bio
                  </Text>
                  <View
                    style={{
                      backgroundColor: colors.surface,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: errors.bio ? colors.error : colors.border,
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      minHeight: 100,
                    }}
                  >
                    <Input
                      placeholder="Parlez-nous de vous..."
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                      style={{
                        backgroundColor: 'transparent',
                        borderWidth: 0,
                        paddingHorizontal: 0,
                        paddingVertical: 0,
                        minHeight: 80,
                      }}
                    />
                  </View>
                  {errors.bio && (
                    <Text
                      style={{
                        fontFamily: 'Satoshi-Regular',
                        fontSize: 12,
                        color: colors.error,
                        marginTop: 4,
                      }}
                    >
                      {errors.bio.message}
                    </Text>
                  )}
                  <Text
                    style={{
                      fontFamily: 'Satoshi-Regular',
                      fontSize: 12,
                      color: colors.muted,
                      marginTop: 4,
                      textAlign: 'right',
                    }}
                  >
                    {value?.length ?? 0}/500
                  </Text>
                </View>
              )}
            />
          </View>

          {/* Save Button */}
          <Button
            variant="primary"
            size="lg"
            onPress={handleSubmit(onSubmit)}
            loading={updateProfileMutation.isPending}
            disabled={!isDirty || updateProfileMutation.isPending}
            style={{ marginTop: 32 }}
          >
            Enregistrer
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
