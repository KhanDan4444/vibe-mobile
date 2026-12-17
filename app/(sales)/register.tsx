import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText as Text } from '@/src/components/AppText';
import { enrollSalesGym, fetchSalesPlans, fetchSalesSummary } from '@/src/api/sales';
import { useAuth } from '@/src/auth/AuthContext';
import { DateField } from '@/src/components/DateField';
import { EnrollStepProgress } from '@/src/components/EnrollStepProgress';
import { EthiopianPhoneField } from '@/src/components/EthiopianPhoneField';
import { ErrorBanner, Field, FieldError, FormScroll, Label, PrimaryButton } from '@/src/components/Form';
import { LoadError } from '@/src/components/LoadError';
import { OptionPickerField } from '@/src/components/OptionPickerField';
import { PageSkeleton } from '@/src/components/Skeleton';
import { PasswordRule } from '@/src/components/PasswordRule';
import { PaymentMethodPicker } from '@/src/components/PaymentMethodPicker';
import { SecondaryButton } from '@/src/components/ui/Button';
import { TabScreenFrame } from '@/src/components/TabScreenFrame';
import { useFlash } from '@/src/context/FlashContext';
import { useTheme } from '@/src/context/PreferencesContext';
import { PAYMENT_METHODS, type PaymentMethod } from '@/src/constants/payments';
import { useThemedStyles } from '@/src/theme/useThemedStyles';
import { dateToIso } from '@/src/utils/date';
import { dismissKeyboard } from '@/src/utils/dismissKeyboard';
import { selectionHaptic } from '@/src/utils/flashHaptic';
import { formatEtb } from '@/src/utils/formatMoney';
import { normalizeEthiopianPhone } from '@/src/utils/phone';

const TRIAL = 'trial';
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SalesRegister() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { token } = useAuth();
  const { showFlash } = useFlash();
  const { colors: c } = useTheme();
  const today = dateToIso(new Date());
  const styles = useThemedStyles((colors) => ({
    sectionTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600' as const,
      letterSpacing: -0.15,
      marginBottom: 12,
      marginTop: 2,
    },
    sectionGap: { marginTop: 8 },
    hint: { color: colors.dim, fontSize: 13, lineHeight: 18, marginTop: 4 },
    switchRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      gap: 12,
      marginBottom: 8,
    },
    switchLabel: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' as const },
    formFooter: {
      marginTop: 20,
      paddingTop: 12,
      width: '100%' as const,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.cardEdge,
    },
    formFooterRow: { flexDirection: 'row' as const, gap: 10 },
    formFooterBtn: { flex: 1, marginTop: 0, marginBottom: 0 },
    warningBox: {
      marginTop: 4,
      flexDirection: 'row' as const,
      alignItems: 'flex-start' as const,
      gap: 10,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: `${colors.warning}40`,
      backgroundColor: colors.warmSoft,
    },
    warningText: { flex: 1, color: colors.warmText, fontSize: 13, lineHeight: 19 },
    trialBox: {
      marginTop: 4,
      flexDirection: 'row' as const,
      alignItems: 'flex-start' as const,
      gap: 10,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: `${colors.statusActive}40`,
      backgroundColor: colors.card,
    },
    trialText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 19 },
  }));

  const [step, setStep] = useState(1);
  const [maxStep, setMaxStep] = useState(1);
  const [gymName, setGymName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [planId, setPlanId] = useState<string | null>(null);
  const [trialDays, setTrialDays] = useState('14');
  const [skipPayment, setSkipPayment] = useState(false);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<PaymentMethod>(PAYMENT_METHODS[1]);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const summaryQuery = useQuery({
    queryKey: ['sales-summary', 'home'],
    queryFn: () => fetchSalesSummary(token!),
    enabled: Boolean(token),
  });
  const plansQuery = useQuery({
    queryKey: ['sales-plans'],
    queryFn: () => fetchSalesPlans(token!),
    enabled: Boolean(token),
  });
  const plans = plansQuery.data?.plans ?? [];
  const isTrial = planId === TRIAL;
  const steps = useMemo(
    () => [
      { id: 'gym', label: t('sales.stepGym') },
      { id: 'sign-in', label: t('sales.stepSignIn') },
      { id: 'plan', label: t('sales.stepPlan') },
      { id: 'payment', label: t('sales.stepPayment') },
    ],
    [t],
  );

  const clearError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const applyErrors = (keys: string[], next: Record<string, string>) => {
    setFieldErrors((prev) => {
      const merged = { ...prev };
      for (const key of keys) {
        if (next[key]) merged[key] = next[key];
        else delete merged[key];
      }
      return merged;
    });
    return Object.keys(next).length === 0;
  };

  const validateStep = (current: number) => {
    if (current === 1) {
      const next: Record<string, string> = {};
      if (!gymName.trim()) next.gymName = t('sales.fieldRequired');
      if (!city.trim()) next.city = t('sales.fieldRequired');
      if (!ownerName.trim()) next.ownerName = t('sales.fieldRequired');
      return applyErrors(['gymName', 'city', 'ownerName'], next);
    }
    if (current === 2) {
      const next: Record<string, string> = {};
      if (email.trim() && !EMAIL_OK.test(email.trim())) next.email = t('forms.emailInvalid');
      if (!normalizeEthiopianPhone(phone)) next.phone = t('sales.phoneInvalid');
      if (!/^[a-z0-9._]{3,30}$/.test(username.trim().toLowerCase())) next.username = t('sales.usernameMin');
      if (password.length < 8) next.password = t('sales.passwordMin');
      if (password !== confirm) next.confirm = t('sales.passwordMismatch');
      return applyErrors(['email', 'phone', 'username', 'password', 'confirm'], next);
    }
    if (current === 3) {
      const next: Record<string, string> = {};
      if (!planId) next.plan = t('sales.planRequired');
      if (planId === TRIAL) {
        const days = Number(trialDays);
        if (!Number.isInteger(days) || days < 1 || days > 366) next.trialDays = t('sales.trialDaysInvalid');
      }
      return applyErrors(['plan', 'trialDays'], next);
    }
    return true;
  };

  const goToStep = (next: number) => {
    setStep(next);
    setMaxStep((reached) => Math.max(reached, next));
  };

  const goNext = () => {
    dismissKeyboard();
    setError('');
    if (!validateStep(step)) return;
    void selectionHaptic();
    goToStep(step + 1);
  };

  const goBack = () => {
    if (step <= 1) return;
    dismissKeyboard();
    setError('');
    void selectionHaptic();
    setStep(step - 1);
  };

  const selectStep = (n: number) => {
    if (n < 1 || n > maxStep || n === step) return;
    dismissKeyboard();
    if (n > step) {
      for (let s = step; s < n; s += 1) {
        if (!validateStep(s)) return;
      }
    }
    setError('');
    void selectionHaptic();
    setStep(n);
  };

  const mutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        gym_name: gymName.trim(),
        city: city.trim(),
        owner_name: ownerName.trim(),
        username: username.trim().toLowerCase(),
        password,
        phone: normalizeEthiopianPhone(phone),
      };
      if (address.trim()) payload.address = address.trim();
      if (email.trim()) payload.email = email.trim();
      if (isTrial) {
        payload.trial_days = Number(trialDays);
        payload.start_date = today;
        payload.skip_payment = true;
      } else if (skipPayment) {
        payload.saas_plan_id = Number(planId);
        payload.skip_payment = true;
        payload.start_date = today;
      } else {
        payload.saas_plan_id = Number(planId);
        payload.amount = Number(amount);
        payload.date = date;
        payload.method = method;
        payload.start_date = date;
      }
      return enrollSalesGym(token!, payload);
    },
    onSuccess: async () => {
      const name = gymName.trim();
      const percent = summaryQuery.data?.commissionPercent;
      const paidAmount = Number(amount);
      let message = t('sales.registered', { name });
      if (isTrial || skipPayment) message = t('sales.registeredUnpaid', { name });
      else if (summaryQuery.data && percent == null) message = t('sales.registeredNoRate', { name });
      else if (percent != null && Number.isFinite(paidAmount) && paidAmount > 0) {
        const cut = Math.round((paidAmount * Number(percent)) / 100 * 100) / 100;
        message = t('sales.registeredPaid', { name, cut: formatEtb(cut) });
      }
      await queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
      showFlash(message);
      router.replace('/(sales)' as Href);
    },
    onError: (err: Error) => setError(err.message),
  });

  const submit = () => {
    dismissKeyboard();
    setError('');
    if (!validateStep(1)) {
      goToStep(1);
      return;
    }
    if (!validateStep(2)) {
      goToStep(2);
      return;
    }
    if (!validateStep(3)) {
      goToStep(3);
      return;
    }
    if (!isTrial && !skipPayment && !(Number(amount) > 0)) {
      setFieldErrors((prev) => ({ ...prev, amount: t('sales.amountInvalid') }));
      return;
    }
    mutation.mutate();
  };

  const pickPlan = (id: string) => {
    setPlanId(id);
    clearError('plan');
    clearError('trialDays');
    if (id !== TRIAL) {
      const plan = plans.find((item) => String(item.id) === id);
      if (plan) setAmount(String(plan.price));
    }
  };

  if (plansQuery.isLoading) {
    return (
      <TabScreenFrame>
        <PageSkeleton />
      </TabScreenFrame>
    );
  }
  if (plansQuery.isError) {
    return (
      <TabScreenFrame>
        <LoadError error={plansQuery.error} onRetry={() => plansQuery.refetch()} />
      </TabScreenFrame>
    );
  }

  const step1Ready = Boolean(gymName.trim() && city.trim() && ownerName.trim());
  const step2Ready = Boolean(phone.trim() && username.trim() && password && confirm);
  const step3Ready = Boolean(planId) && (!isTrial || trialDays.trim().length > 0);
  const step4Ready = isTrial || skipPayment || Number(amount) > 0;

  return (
    <TabScreenFrame>
      <FormScroll contentContainerStyle={{ paddingBottom: 16 }}>
        <EnrollStepProgress steps={steps} current={step} maxReached={maxStep} onSelect={selectStep} />
        {error ? <ErrorBanner message={error} /> : null}

        {step === 1 ? (
          <>
            <Text style={styles.sectionTitle}>{t('signup.sectionGym')}</Text>
            <Label required>{t('sales.gymName')}</Label>
            <Field value={gymName} onChangeText={(v) => { setGymName(v); clearError('gymName'); }} autoCapitalize="words" error={Boolean(fieldErrors.gymName)} />
            <FieldError message={fieldErrors.gymName} />
            <Label required>{t('sales.city')}</Label>
            <Field value={city} onChangeText={(v) => { setCity(v); clearError('city'); }} autoCapitalize="words" error={Boolean(fieldErrors.city)} />
            <FieldError message={fieldErrors.city} />
            <Label>{t('forms.address')}</Label>
            <Field value={address} onChangeText={setAddress} />
            <Label required>{t('sales.ownerName')}</Label>
            <Field value={ownerName} onChangeText={(v) => { setOwnerName(v); clearError('ownerName'); }} autoCapitalize="words" error={Boolean(fieldErrors.ownerName)} />
            <FieldError message={fieldErrors.ownerName} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={styles.sectionTitle}>{t('signup.sectionAccount')}</Text>
            <Label required>{t('sales.phone')}</Label>
            <EthiopianPhoneField value={phone} onChangeText={(v) => { setPhone(v); clearError('phone'); }} error={Boolean(fieldErrors.phone)} />
            <FieldError message={fieldErrors.phone} />
            <Label required>{t('sales.username')}</Label>
            <Field
              value={username}
              onChangeText={(v) => { setUsername(v.toLowerCase()); clearError('username'); }}
              autoCapitalize="none"
              autoComplete="off"
              error={Boolean(fieldErrors.username)}
            />
            <Text style={styles.hint}>{t('signup.usernameHint')}</Text>
            <FieldError message={fieldErrors.username} />
            <Label>{t('forms.emailOptional')}</Label>
            <Field
              value={email}
              onChangeText={(v) => { setEmail(v); clearError('email'); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={Boolean(fieldErrors.email)}
            />
            <FieldError message={fieldErrors.email} />
            <Label required>{t('sales.password')}</Label>
            <Field value={password} onChangeText={(v) => { setPassword(v); clearError('password'); }} secureTextEntry autoComplete="off" error={Boolean(fieldErrors.password)} />
            <PasswordRule show={password.length > 0} ok={password.length >= 8} label={t('sales.passwordMin')} />
            <FieldError message={fieldErrors.password} />
            <Label required>{t('sales.confirmPassword')}</Label>
            <Field value={confirm} onChangeText={(v) => { setConfirm(v); clearError('confirm'); }} secureTextEntry autoComplete="off" error={Boolean(fieldErrors.confirm)} />
            <FieldError message={fieldErrors.confirm} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={styles.sectionTitle}>{t('sales.stepPlan')}</Text>
            {plans.length === 0 ? <Text style={[styles.hint, { marginBottom: 12 }]}>{t('sales.planOrTrial')}</Text> : null}
            <OptionPickerField
              label={t('sales.plan')}
              required
              placeholder={t('sales.selectPlan')}
              sheetTitle={t('sales.plan')}
              value={planId}
              onChange={pickPlan}
              error={Boolean(fieldErrors.plan)}
              errorMessage={fieldErrors.plan}
              options={[
                { value: TRIAL, label: t('sales.freeTrial') },
                ...plans.map((plan) => ({
                  value: String(plan.id),
                  label: `${plan.name} · ${plan.price} ETB`,
                })),
              ]}
            />
            {isTrial ? (
              <>
                <Label required>{t('sales.trialDays')}</Label>
                <Field value={trialDays} onChangeText={(v) => { setTrialDays(v); clearError('trialDays'); }} keyboardType="numeric" error={Boolean(fieldErrors.trialDays)} />
                <Text style={styles.hint}>{t('sales.freeTrialHint')}</Text>
                <FieldError message={fieldErrors.trialDays} />
              </>
            ) : null}
          </>
        ) : null}

        {step === 4 ? (
          <>
            <Text style={styles.sectionTitle}>{t('sales.stepPayment')}</Text>
            {isTrial ? (
              <View style={styles.trialBox}>
                <Ionicons name="checkmark-circle" size={18} color={c.statusActive} style={{ marginTop: 1 }} />
                <Text style={styles.trialText}>{t('sales.trialStays', { days: Number(trialDays) > 0 ? trialDays : '—' })}</Text>
              </View>
            ) : (
              <>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>{t('sales.skipPayment')}</Text>
                  <Switch
                    value={skipPayment}
                    onValueChange={(value) => {
                      dismissKeyboard();
                      setSkipPayment(value);
                      clearError('amount');
                    }}
                    trackColor={{ false: c.border, true: c.accent }}
                  />
                </View>
                {skipPayment ? (
                  <View style={styles.warningBox}>
                    <Ionicons name="alert-circle" size={18} color={c.warning} style={{ marginTop: 1 }} />
                    <Text style={styles.warningText}>{t('sales.unpaidStays')}</Text>
                  </View>
                ) : (
                  <>
                    <Label required>{t('sales.amount')}</Label>
                    <Field value={amount} onChangeText={(v) => { setAmount(v); clearError('amount'); }} keyboardType="decimal-pad" error={Boolean(fieldErrors.amount)} />
                    <FieldError message={fieldErrors.amount} />
                    <Label required>{t('sales.paymentDate')}</Label>
                    <DateField value={date} onChange={setDate} />
                    <Text style={styles.hint}>{t('sales.licenseStartHint')}</Text>
                    <View style={{ height: 12 }} />
                    <PaymentMethodPicker value={method} onChange={setMethod} />
                  </>
                )}
              </>
            )}
            <Text style={[styles.hint, { marginTop: 12 }]}>{t('sales.registerHelp')}</Text>
          </>
        ) : null}

        <View style={styles.formFooter}>
          <View style={styles.formFooterRow}>
            {step > 1 ? (
              <SecondaryButton label={t('common.back')} onPress={goBack} style={styles.formFooterBtn} />
            ) : null}
            {step < 4 ? (
              <PrimaryButton
                label={t('common.continue')}
                onPress={goNext}
                disabled={step === 1 ? !step1Ready : step === 2 ? !step2Ready : !step3Ready}
                style={styles.formFooterBtn}
              />
            ) : (
              <PrimaryButton
                label={t('sales.registerGym')}
                onPress={submit}
                loading={mutation.isPending}
                disabled={!step4Ready || mutation.isPending}
                style={styles.formFooterBtn}
              />
            )}
          </View>
        </View>
      </FormScroll>
    </TabScreenFrame>
  );
}
