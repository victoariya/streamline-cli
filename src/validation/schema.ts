import { Validator, ValidationResult } from './validator';

export interface SchemaDefinition {
  [key: string]: Validator;
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: Record<string, string[]>;
}

export class Schema {
  private definition: SchemaDefinition;

  constructor(definition: SchemaDefinition) {
    this.definition = definition;
  }

  async validate(data: Record<string, any>): Promise<SchemaValidationResult> {
    const errors: Record<string, string[]> = {};
    let valid = true;

    for (const [key, validator] of Object.entries(this.definition)) {
      const value = data[key];
      const result = await validator.validate(value);
      
      if (!result.valid) {
        errors[key] = result.errors;
        valid = false;
      }
    }

    return { valid, errors };
  }

  static create(definition: SchemaDefinition): Schema {
    return new Schema(definition);
  }
}