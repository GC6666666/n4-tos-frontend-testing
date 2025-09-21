/**
 * Order validation utilities for N4 TOS Frontend
 * Provides validation rules and functions for order forms
 */

import { OrderFormData, OrderValidationErrors } from '../../types/order.types';

export interface ValidationRule {
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: any) => boolean;
  message: string;
}

export interface ValidationRules {
  [key: string]: ValidationRule[];
}

/**
 * Validation rules for order form fields
 */
export const orderValidationRules: ValidationRules = {
  toNbr: [
    {
      required: true,
      message: 'Order number is required'
    },
    {
      min: 3,
      max: 50,
      message: 'Order number must be between 3 and 50 characters'
    },
    {
      pattern: /^[A-Z0-9_-]+$/,
      message: 'Order number can only contain uppercase letters, numbers, underscores, and hyphens'
    }
  ],
  equipmentId: [
    {
      required: true,
      message: 'Equipment ID is required'
    },
    {
      min: 2,
      max: 20,
      message: 'Equipment ID must be between 2 and 20 characters'
    },
    {
      pattern: /^[A-Z0-9_-]+$/,
      message: 'Equipment ID can only contain uppercase letters, numbers, underscores, and hyphens'
    }
  ],
  yardId: [
    {
      required: true,
      message: 'Yard ID is required'
    },
    {
      min: 1,
      max: 10,
      message: 'Yard ID must be between 1 and 10 characters'
    },
    {
      pattern: /^[A-Z0-9]+$/,
      message: 'Yard ID can only contain uppercase letters and numbers'
    }
  ],
  blockId: [
    {
      required: true,
      message: 'Block ID is required'
    },
    {
      min: 1,
      max: 10,
      message: 'Block ID must be between 1 and 10 characters'
    },
    {
      pattern: /^[A-Z0-9]+$/,
      message: 'Block ID can only contain uppercase letters and numbers'
    }
  ],
  bayNumber: [
    {
      required: true,
      message: 'Bay number is required'
    },
    {
      min: 1,
      max: 99,
      message: 'Bay number must be between 1 and 99'
    }
  ],
  cellNumber: [
    {
      required: true,
      message: 'Cell number is required'
    },
    {
      min: 1,
      max: 20,
      message: 'Cell number must be between 1 and 20'
    }
  ],
  tierLevel: [
    {
      required: true,
      message: 'Tier level is required'
    },
    {
      min: 1,
      max: 10,
      message: 'Tier level must be between 1 and 10'
    }
  ],
  workInstruction: [
    {
      max: 500,
      message: 'Work instruction cannot exceed 500 characters'
    }
  ],
  priority: [
    {
      min: 1,
      max: 10,
      message: 'Priority must be between 1 and 10'
    }
  ],
  notes: [
    {
      max: 1000,
      message: 'Notes cannot exceed 1000 characters'
    }
  ]
};

/**
 * Validates a single field value against its rules
 */
export function validateField(fieldName: string, value: any): string | null {
  const rules = orderValidationRules[fieldName];
  if (!rules) return null;

  for (const rule of rules) {
    // Check required
    if (rule.required && (!value || (typeof value === 'string' && value.trim() === ''))) {
      return rule.message;
    }

    // Skip other validations if value is empty and not required
    if (!value || (typeof value === 'string' && value.trim() === '')) {
      continue;
    }

    // Check string length
    if (typeof value === 'string') {
      if (rule.min && value.length < rule.min) {
        return rule.message;
      }
      if (rule.max && value.length > rule.max) {
        return rule.message;
      }
    }

    // Check number range
    if (typeof value === 'number') {
      if (rule.min && value < rule.min) {
        return rule.message;
      }
      if (rule.max && value > rule.max) {
        return rule.message;
      }
    }

    // Check pattern
    if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
      return rule.message;
    }

    // Check custom validation
    if (rule.custom && !rule.custom(value)) {
      return rule.message;
    }
  }

  return null;
}

/**
 * Validates all fields in an order form
 */
export function validateOrderForm(formData: OrderFormData): OrderValidationErrors {
  const errors: OrderValidationErrors = {};

  // Validate each field
  Object.keys(orderValidationRules).forEach(fieldName => {
    const fieldValue = (formData as any)[fieldName];
    const error = validateField(fieldName, fieldValue);
    if (error) {
      (errors as any)[fieldName] = error;
    }
  });

  // Additional cross-field validations
  // Example: Check if bay/cell/tier combination is valid
  if (formData.bayNumber && formData.cellNumber && formData.tierLevel) {
    // Add custom validation logic here if needed
  }

  return errors;
}

/**
 * Checks if the form has any validation errors
 */
export function hasValidationErrors(errors: OrderValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * Gets validation rules for Ant Design form validation
 */
export function getAntdValidationRules(fieldName: string) {
  const rules = orderValidationRules[fieldName];
  if (!rules) return [];

  return rules.map(rule => {
    const antdRule: any = {
      message: rule.message
    };

    if (rule.required) {
      antdRule.required = true;
    }

    if (rule.min !== undefined && rule.max !== undefined) {
      if (typeof rule.min === 'number' && fieldName.includes('Number') || fieldName.includes('Level')) {
        // For number fields
        antdRule.type = 'number';
        antdRule.min = rule.min;
        antdRule.max = rule.max;
      } else {
        // For string fields
        antdRule.min = rule.min;
        antdRule.max = rule.max;
      }
    }

    if (rule.pattern) {
      antdRule.pattern = rule.pattern;
    }

    if (rule.custom) {
      antdRule.validator = (_: any, value: any) => {
        if (!value || rule.custom!(value)) {
          return Promise.resolve();
        }
        return Promise.reject(new Error(rule.message));
      };
    }

    return antdRule;
  });
}

/**
 * Real-time validation for form fields
 */
export function validateFieldRealTime(fieldName: string, value: any, formData: OrderFormData): string | null {
  // First validate the field itself
  const fieldError = validateField(fieldName, value);
  if (fieldError) return fieldError;

  // Then check for cross-field validations
  // Example: If changing yard, ensure it's compatible with block
  if (fieldName === 'yardId' && formData.blockId) {
    // Add yard-block compatibility check here
  }

  return null;
}

/**
 * Sanitizes form data before submission
 */
export function sanitizeOrderFormData(formData: OrderFormData): OrderFormData {
  const sanitized: OrderFormData = { ...formData };

  // Trim string fields
  if (sanitized.toNbr) sanitized.toNbr = sanitized.toNbr.trim().toUpperCase();
  if (sanitized.equipmentId) sanitized.equipmentId = sanitized.equipmentId.trim().toUpperCase();
  if (sanitized.yardId) sanitized.yardId = sanitized.yardId.trim().toUpperCase();
  if (sanitized.blockId) sanitized.blockId = sanitized.blockId.trim().toUpperCase();
  if (sanitized.workInstruction) sanitized.workInstruction = sanitized.workInstruction.trim();
  if (sanitized.notes) sanitized.notes = sanitized.notes.trim();

  return sanitized;
}