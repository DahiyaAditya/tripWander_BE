const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const Ajv = require("ajv");
const addFormats = require("ajv-formats");


const openApiPath = path.join(__dirname, "../openapi.yaml");
const openApi = yaml.load(fs.readFileSync(openApiPath, "utf8"));

const ajv = new Ajv({
    allErrors: true,
    strict: false,
    removeAdditional: false
});

addFormats(ajv);

function validatePayload(payload, schemaName) {
    const schema = openApi.components?.schemas?.[schemaName];
    if (!schema) {
        return {
            isValid: false,
            errors: [`Unknown OpenAPI schema: ${schemaName}`]
        };
    }

    const validate = ajv.compile(schema);
    const valid = validate(payload);

    return {
        isValid: valid,
        errors: valid
            ? []
            : (validate.errors || []).map(error => {
                const location = error.instancePath || "body";
                return `${location} ${error.message}`;
            })
    };
}

module.exports = { validatePayload };