export type ValidationRule<T = any> = (value: T) => boolean | string | Promise<boolean | string>;

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export class Validator<T = any> {
  private rules: ValidationRule<T>[] = [];

  addRule(rule: ValidationRule<T>): this {
    this.rules.push(rule);
    return this;
  }

  async validate(value: T): Promise<ValidationResult> {
    const errors: string[] = [];

    for (const rule of this.rules) {
      const result = await rule(value);
      if (result !== true) {
        errors.push(typeof result === 'string' ? result : 'Validation failed');
      }
    }

    return { valid: errors.length === 0, errors };
  }

  required(message: string = 'Value is required'): this {
    return this.addRule((value) => {
      if (value === null || value === undefined || value === '') {
        return message;
      }
      return true;
    });
  }

  minLength(min: number, message?: string): this {
    return this.addRule((value) => {
      const str = String(value);
      if (str.length < min) {
        return message || `Minimum length is ${min}`;
      }
      return true;
    });
  }

  maxLength(max: number, message?: string): this {
    return this.addRule((value) => {
      const str = String(value);
      if (str.length > max) {
        return message || `Maximum length is ${max}`;
      }
      return true;
    });
  }

  pattern(regex: RegExp, message?: string): this {
    return this.addRule((value) => {
      if (!regex.test(String(value))) {
        return message || 'Value does not match pattern';
      }
      return true;
    });
  }

  email(message: string = 'Invalid email address'): this {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return this.pattern(emailRegex, message);
  }

  url(message: string = 'Invalid URL'): this {
    return this.addRule((value) => {
      try {
        new URL(String(value));
        return true;
      } catch {
        return message;
      }
    });
  }

  numeric(message: string = 'Value must be numeric'): this {
    return this.addRule((value) => {
      if (isNaN(Number(value))) {
        return message;
      }
      return true;
    });
  }

  min(min: number, message?: string): this {
    return this.addRule((value) => {
      const num = Number(value);
      if (num < min) {
        return message || `Minimum value is ${min}`;
      }
      return true;
    });
  }

  max(max: number, message?: string): this {
    return this.addRule((value) => {
      const num = Number(value);
      if (num > max) {
        return message || `Maximum value is ${max}`;
      }
      return true;
    });
  }

  oneOf(values: any[], message?: string): this {
    return this.addRule((value) => {
      if (!values.includes(value)) {
        return message || `Value must be one of: ${values.join(', ')}`;
      }
      return true;
    });
  }

  custom(fn: ValidationRule<T>): this {
    return this.addRule(fn);
  }
}