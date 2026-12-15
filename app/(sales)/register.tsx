import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText as Text } from '@/src/components/AppText';
import { enrollSalesGym, fetchSalesPlans, fetchSalesSummary } from '@/src/api/sales';
import { useAuth } from '@/src/auth/AuthContext';
import { DateField } from '@/src/components/DateField';
import { EthiopianPhoneField } from '@/src/components/EthiopianPhoneField';
import { ErrorBanner, Field, FieldError, FormScroll, Label, PrimaryButton } from '@/src/components/Form';
import { LoadError } from '@/src/components/LoadError';
import { OptionPickerField } from '@/src/components/OptionPickerField';
import { PageSkeleton } from '@/src/components/Skeleton';
import { PasswordRule } from '@/src/components/PasswordRule';
import { PaymentMethodPicker } from '@/src/components/PaymentMethodPicker';
import { FilterChip } from '@/src/components/FilterChip';
import { TabScreenFrame } from '@/src/components/TabScreenFrame';
import { useFlash } from '@/src/context/FlashContext';
import { useTheme } from '@/src/context/PreferencesContext';
import { PAYMENT_METHODS, type PaymentMethod } from '@/src/constants/payments';
import { dateToIso } from '@/src/utils/date';
import { formatEtb } from '@/src/utils/formatMoney';
import { normalizeEthiopianPhone } from '@/src/utils/phone';

export default function SalesRegister() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { token } = useAuth();
  const { showFlash } = useFlash();
  const { colors: c } = useTheme();
  const today = dateToIso(new Date());

  const [trial, setTrial] = useState(false);
  const [gymName, setGymName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [planId, setPlanId] = useState<string | null>(null);
  const [trialDays, setTrialDays] = useState('14');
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

  useEffect(() => {
    const plan = plans.find((item) => String(item.id) === planId);
    if (plan) setAmount(String(plan.price));
  }, [planId, plans]);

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
      if (trial) {
        payload.trial_days = Number(trialDays);
        payload.start_date = today;
        payload.skip_payment = true;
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
      if (trial) message = t('sales.registeredUnpaid', { name });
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
    const next: Record<string, string> = {};
    if (!gymName.trim()) next.gymName = t('sales.fieldRequired');
    if (!city.trim()) next.city = t('sales.fieldRequired');
    if (!ownerName.trim()) next.ownerName = t('sales.fieldRequired');
    if (!normalizeEthiopianPhone(phone)) next.phone = t('sales.phoneInvalid');
    if (!/^[a-z0-9._]{3,30}$/.test(username.trim().toLowerCase())) next.username = t('sales.usernameMin');
    if (password.length < 8) next.password = t('sales.passwordMin');
    if (password !== confirm) next.confirm = t('sales.passwordMismatch');
    if (trial) {
      const days = Number(trialDays);
      if (!Number.isInteger(days) || days < 1 || days > 366) next.trialDays = t('sales.trialDaysInvalid');
    } else if (!planId) {
      next.plan = t('sales.planRequired');
    } else if (!(Number(amount) > 0)) {
      next.amount = t('sales.amountInvalid');
    }
    setFieldErrors(next);
    setError('');
    if (Object.keys(next).length) return;
    mutation.mutate();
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

  return (
    <TabScreenFrame>
      <FormScroll>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          <FilterChip label={t('sales.paidPlan')} selected={!trial} onPress={() => setTrial(false)} />
          <FilterChip label={t('sales.freeTrial')} selected={trial} onPress={() => setTrial(true)} />
        </View>
        <Label required>{t('sales.gymName')}</Label>
        <Field value={gymName} onChangeText={setGymName} autoCapitalize="words" error={Boolean(fieldErrors.gymName)} />
        <FieldError message={fieldErrors.gymName} />
        <Label required>{t('sales.city')}</Label>
        <Field value={city} onChangeText={setCity} autoCapitalize="words" error={Boolean(fieldErrors.city)} />
        <FieldError message={fieldErrors.city} />
        <Label>{t('sales.address')}</Label>
        <Field value={address} onChangeText={setAddress} />
        <Label required>{t('sales.ownerName')}</Label>
        <Field value={ownerName} onChangeText={setOwnerName} autoCapitalize="words" error={Boolean(fieldErrors.ownerName)} />
        <FieldError message={fieldErrors.ownerName} />
        <Label required>{t('sales.phone')}</Label>
        <EthiopianPhoneField value={phone} onChangeText={setPhone} error={Boolean(fieldErrors.phone)} />
        <FieldError message={fieldErrors.phone} />
        <Label required>{t('sales.username')}</Label>
        <Field value={username} onChangeText={setUsername} autoCapitalize="none" autoComplete="off" error={Boolean(fieldErrors.username)} />
        <FieldError message={fieldErrors.username} />
        <Label required>{t('sales.password')}</Label>
        <Field value={password} onChangeText={setPassword} secureTextEntry autoComplete="off" error={Boolean(fieldErrors.password)} />
        <PasswordRule show={password.length > 0} ok={password.length >= 8} label={t('sales.passwordMin')} />
        <FieldError message={fieldErrors.password} />
        <Label required>{t('sales.confirmPassword')}</Label>
        <Field value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="off" error={Boolean(fieldErrors.confirm)} />
        <FieldError message={fieldErrors.confirm} />
        {trial ? (
          <>
            <Label required>{t('sales.trialDays')}</Label>
            <Field value={trialDays} onChangeText={setTrialDays} keyboardType="numeric" error={Boolean(fieldErrors.trialDays)} />
            <FieldError message={fieldErrors.trialDays} />
          </>
        ) : (
          <>
            <OptionPickerField
              label={t('sales.plan')}
              required
              placeholder={t('sales.plan')}
              sheetTitle={t('sales.plan')}
              value={planId}
              onChange={setPlanId}
              error={Boolean(fieldErrors.plan)}
              errorMessage={fieldErrors.plan}
              options={plans.map((plan) => ({
                value: String(plan.id),
                label: `${plan.name} · ${plan.price} ETB`,
              }))}
            />
            <Label required>{t('sales.amount')}</Label>
            <Field value={amount} onChangeText={setAmount} keyboardType="decimal-pad" error={Boolean(fieldErrors.amount)} />
            <FieldError message={fieldErrors.amount} />
            <Label required>{t('sales.paymentDate')}</Label>
            <DateField value={date} onChange={setDate} />
            <View style={{ height: 12 }} />
            <PaymentMethodPicker value={method} onChange={setMethod} />
          </>
        )}
        {error ? <ErrorBanner message={error} /> : null}
        <Text style={{ color: c.muted, fontSize: 13, marginTop: 8, marginBottom: 12 }}>{t('sales.registerHelp')}</Text>
        <PrimaryButton
          label={t('sales.registerGym')}
          onPress={submit}
          loading={mutation.isPending}
          disabled={mutation.isPending}
        />
      </FormScroll>
    </TabScreenFrame>
  );
}
