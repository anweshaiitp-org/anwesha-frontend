/** What we accept for each document, as props for FileDropzone. */
export const AADHAAR_FILE = {
    label: 'Aadhaar card (PDF)',
    hint: 'PDF without a password, up to 5 MB',
    accept: 'application/pdf,.pdf',
    allowedMimeTypes: ['application/pdf'],
    allowedExtensions: ['pdf'],
    kind: 'file',
}

export const COLLEGE_ID_FILE = {
    label: 'College ID card (image)',
    hint: 'PNG, JPG or JPEG, up to 5 MB',
    accept: 'image/png,image/jpeg,.png,.jpg,.jpeg',
    allowedMimeTypes: ['image/png', 'image/jpeg', 'image/jpg'],
    allowedExtensions: ['png', 'jpg', 'jpeg'],
    kind: 'image',
}

const TYPES = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' }

/** FileDropzone has already checked the extension. */
export const contentTypeOf = (file) => TYPES[file.name.split('.').pop().toLowerCase()]

export const missingDocuments = (member) =>
    [!member.aadhar_uploaded && 'Aadhaar', !member.college_id_uploaded && 'college ID'].filter(Boolean)
