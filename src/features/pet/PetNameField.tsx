import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Field, Select } from '../../components/ui'
import { petName, toStored } from './petName'
import { PET_NAMES } from './petRules'

type Props = { /** 13 or older with an account: may type a name. Everyone else chooses from the list. */ mayType: boolean; value: string; onChange: (name: string) => void; error?: string | null }

/** The pet's name: typed with suggestions, or chosen from the list. The database applies the same rule. */
export function PetNameField({ mayType, value, onChange, error }: Props) {
  const { t } = useTranslation()
  const list = useId()
  if (!mayType)
    return (
      <Select label={t('pet.nameLabel')} value={value} onChange={(e) => onChange(e.target.value)}>
        {PET_NAMES.map((n) => (
          <option key={n} value={n}>
            {petName(t, n)}
          </option>
        ))}
      </Select>
    )
  return (
    <>
      <Field label={t('pet.nameLabel')} hint={t('pet.nameHint')} value={petName(t, value)} maxLength={16} autoComplete="off" list={list} error={error ? t(error) : undefined} onChange={(e) => onChange(toStored(t, e.target.value))} />
      <datalist id={list}>
        {PET_NAMES.map((n) => (
          <option key={n} value={petName(t, n)} />
        ))}
      </datalist>
    </>
  )
}
