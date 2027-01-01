import { GENDER_OPTIONS } from '../../lib/fest'
import { DateInput, Select } from './controls'
import { Field, Input } from './ui'

export default function PersonFields({ idPrefix, values, errors = {}, onChange, disabled, emailHint, emailStatus, collegeHint, aadharHint, aadharRequired }) {
    const id = (field) => `${idPrefix}-${field}`
    const bind = (field) => ({
        id: id(field),
        name: field,
        value: values[field] || '',
        onChange: (event) => onChange(field, event.target.value),
        disabled,
        error: errors[field],
    })

    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <Field id={id('full_name')} label="Full name" required error={errors.full_name} className="sm:col-span-2">
                <Input {...bind('full_name')} autoComplete="name" placeholder="As on college ID" />
            </Field>

            <Field id={id('email_id')} label="Email" required error={errors.email_id} hint={emailStatus ? undefined : emailHint}>
                <Input {...bind('email_id')} type="email" autoComplete="email" inputMode="email" placeholder="name@example.com" hint={emailStatus ? undefined : emailHint} />
                {emailStatus}
            </Field>

            <Field id={id('phone_number')} label="Phone number" required error={errors.phone_number}>
                <Input {...bind('phone_number')} type="tel" autoComplete="tel" inputMode="tel" placeholder="10-digit mobile number" />
            </Field>

            <Field id={id('gender')} label="Gender" required error={errors.gender}>
                <Select {...bind('gender')}>
                    <option value="">Select gender</option>
                    {GENDER_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </Select>
            </Field>

            <Field id={id('dob')} label="Date of birth" required error={errors.dob}>
                <DateInput {...bind('dob')} max={new Date().toISOString().slice(0, 10)} />
            </Field>

            <Field id={id('college_name')} label="College name" required error={errors.college_name} hint={collegeHint}>
                <Input {...bind('college_name')} autoComplete="organization" placeholder="Your college or institute" hint={collegeHint} />
            </Field>

            <Field id={id('college_id_number')} label="College ID / roll number" required error={errors.college_id_number}>
                <Input {...bind('college_id_number')} placeholder="e.g. 2101CS01" />
            </Field>

            <Field id={id('aadhar_number')} label="Aadhaar number" required={aadharRequired} error={errors.aadhar_number} hint={aadharHint || 'Optional, 12 digits.'} className="sm:col-span-2">
                <Input
                    {...bind('aadhar_number')}
                    onChange={(event) => onChange('aadhar_number', event.target.value.replace(/[^\d\s]/g, ''))}
                    inputMode="numeric"
                    maxLength={14}
                    autoComplete="off"
                    placeholder="XXXX XXXX XXXX"
                    hint={aadharHint || 'Optional, 12 digits.'}
                />
            </Field>
        </div>
    )
}
