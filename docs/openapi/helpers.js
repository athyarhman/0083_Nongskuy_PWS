'use strict';

/** Utilitas kecil untuk menyusun objek path OpenAPI tanpa pengulangan. */

function schemaRef(name) {
  return { $ref: `#/components/schemas/${name}` };
}

/** Respons sukses berisi amplop JSON `{ success, message, data, meta? }`. */
function success(schemaName, description) {
  return {
    description,
    content: { 'application/json': { schema: schemaRef(schemaName) } },
  };
}

/** Referensi ke komponen respons error bersama (400/401/403/404/409/500/...). */
function error(name) {
  return { $ref: `#/components/responses/${name}` };
}

/** Body JSON wajib dengan contoh opsional. */
function jsonBody(schemaName, example) {
  const media = { schema: schemaRef(schemaName) };
  if (example) media.example = example;
  return { required: true, content: { 'application/json': media } };
}

/** Body JSON opsional (misalnya logout tanpa refreshToken). */
function optionalJsonBody(schemaName, example) {
  const media = { schema: schemaRef(schemaName) };
  if (example) media.example = example;
  return { required: false, content: { 'application/json': media } };
}

/** Query string ke objek parameter ?a=1&b=2 yang mudah dibaca di deskripsi. */
function queryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    search.append(key, String(value));
  }
  return `?${search.toString()}`;
}

function param(componentName) {
  return { $ref: `#/components/parameters/${componentName}` };
}

function queryParam(name, description, schema, example) {
  const paramSchema = example !== undefined ? { ...schema, example } : schema;
  return { name, in: 'query', required: false, description, schema: paramSchema };
}

module.exports = {
  schemaRef,
  success,
  error,
  jsonBody,
  optionalJsonBody,
  queryString,
  param,
  queryParam,
};
