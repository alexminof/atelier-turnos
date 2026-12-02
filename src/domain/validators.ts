export interface BookingFormValues {
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
}

export interface BookingFormErrors {
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
}

export function validateBookingForm(values: BookingFormValues): BookingFormErrors {
  const errors: BookingFormErrors = {};
  const trimmedName = values.clientName.trim();
  const digitsPhone = values.clientPhone.replace(/\D/g, '');
  const trimmedEmail = values.clientEmail?.trim() ?? '';

  if (trimmedName.length < 2) {
    errors.clientName = 'Ingresa un nombre válido (mínimo 2 caracteres).';
  }

  if (digitsPhone.length < 8) {
    errors.clientPhone = 'Ingresa un teléfono o WhatsApp válido (mínimo 8 dígitos).';
  }

  if (trimmedEmail.length > 0) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      errors.clientEmail = 'El formato del correo electrónico no es válido.';
    }
  }

  return errors;
}

export interface ServiceFormValues {
  name: string;
  durationMinutes: number;
  price: number;
}

export interface ServiceFormErrors {
  name?: string;
  durationMinutes?: string;
  price?: string;
}

export function validateServiceForm(values: ServiceFormValues): ServiceFormErrors {
  const errors: ServiceFormErrors = {};
  if (values.name.trim().length < 3) {
    errors.name = 'El nombre del servicio debe tener al menos 3 caracteres.';
  }
  if (!Number.isFinite(values.durationMinutes) || values.durationMinutes < 15) {
    errors.durationMinutes = 'La duración mínima es de 15 minutos.';
  }
  if (!Number.isFinite(values.price) || values.price <= 0) {
    errors.price = 'El precio debe ser mayor a 0.';
  }
  return errors;
}
