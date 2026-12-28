import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { orderFingerprint, validatePlayerInput } from "../src/lib/orders/input";
import { classifyMidtrans, isTrustedSnapUrl, validNotificationSignature } from "../src/lib/payments/midtrans";
import { canTransitionOrderStatus } from "../src/lib/orders/status";

test("fingerprint is stable across key order but rejects changed payload", () => {
  const base = { gameProductId: "g", customerInput: { playerId: "1", zoneId: "2" } };
  assert.equal(orderFingerprint(base), orderFingerprint({ ...base, customerInput: { zoneId: "2", playerId: "1" } }));
  assert.notEqual(orderFingerprint(base), orderFingerprint({ ...base, customerInput: { playerId: "9", zoneId: "2" } }));
  assert.notEqual(orderFingerprint(base), orderFingerprint({ ...base, phone: "081234567" }));
});
test("player input enforces required fields and rejects unknown/nested/unsafe fields", () => {
  const schema = { fields: [{ name: "playerId", required: true }, { name: "zoneId", required: true }] };
  assert.deepEqual(validatePlayerInput(schema,{playerId:" 1 ",zoneId:"2"}), {playerId:"1",zoneId:"2"});
  assert.equal(validatePlayerInput(schema,{playerId:"1"}),null);
  assert.equal(validatePlayerInput(schema,{playerId:"1",zoneId:"2",extra:"3"}),null);
  assert.equal(validatePlayerInput(schema,{playerId:{x:1},zoneId:"2"}),null);
  assert.equal(validatePlayerInput({fields:[{name:"constructor",required:true}]},{constructor:"1"}),null);
});
test("only authoritative accepted capture or settlement authorizes payment", () => {
  assert.equal(classifyMidtrans({transaction_status:"capture", fraud_status:"accept"}),"PAID");
  assert.equal(classifyMidtrans({transaction_status:"capture", fraud_status:"challenge"}),"PENDING");
  assert.equal(classifyMidtrans({transaction_status:"capture"}),"PENDING");
  assert.equal(classifyMidtrans({transaction_status:"settlement"}),"PAID");
  assert.equal(classifyMidtrans({transaction_status:"settlement",fraud_status:"deny"}),"FAILED");
  assert.equal(classifyMidtrans({transaction_status:"refund"}),"REVIEW");
  assert.equal(classifyMidtrans({transaction_status:"expire"}),"EXPIRED");
});
test("notification signature and redirect origin reject tampering", () => {
  const data = {order_id:"ord",status_code:"200",gross_amount:"10000.00"};
  const signature_key = createHash("sha512").update("ord20010000.00secret").digest("hex");
  assert.equal(validNotificationSignature({...data,signature_key},"secret"),true);
  assert.equal(validNotificationSignature({...data,gross_amount:"1.00",signature_key},"secret"),false);
  const origin="https://app.sandbox.midtrans.com";
  assert.equal(isTrustedSnapUrl(origin+"/snap/v2/vtweb/test",origin),true);
  assert.equal(isTrustedSnapUrl(origin+".example.com/snap/test",origin),false);
});
test("order status cannot skip processing", () => {
  assert.equal(canTransitionOrderStatus("AWAITING_PAYMENT","COMPLETED"),false);
  assert.equal(canTransitionOrderStatus("PROCESSING","COMPLETED"),true);
});
