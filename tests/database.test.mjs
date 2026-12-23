import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
test("Rerunnable migrations, published visibility, redirects and role boundaries in embedded Postgres", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create schema auth;create schema storage;
 create role anon;create role authenticated;create role service_role bypassrls;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.test_uid',true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id bigint generated always as identity,bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage,public to anon,authenticated;
 grant select,insert on storage.objects to authenticated;grant select on storage.objects to anon;`);
    for (let pass = 0; pass < 2; pass++)
      for (const file of ["001_agency.sql", "002_private_settings.sql"])
        await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
    const uid = "00000000-0000-4000-8000-100000000001";
    await db.query("insert into auth.users values($1)", [uid]);
    await db.query("insert into cja_profiles values($1,'editor')", [uid]);
    await db.exec(
      "insert into cja_enquiries(id,kind,source,consent_at,payload) values(gen_random_uuid(),'callback','/contact',now(),'{}');insert into storage.objects(bucket_id,name) values('cja-owner','private.webp');set role authenticated;",
    );
    await db.query("select set_config('app.test_uid',$1,false)", [uid]);
    const row = { id: "example", slug: "first", status: "draft", demo: false };
    await db.query(
      "insert into cja_records(kind,id,slug,status,demo,payload) values('posts','example','first','draft',false,$1)",
      [JSON.stringify(row)],
    );
    await assert.rejects(db.exec("update cja_profiles set role='owner'"));
    assert.equal(
      (await db.query("select * from cja_enquiries")).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      0,
    );
    await db.exec("set role anon");
    assert.equal((await db.query("select * from cja_records")).rows.length, 0);
    await db.exec(
      "set role authenticated; update cja_records set status='published',payload=jsonb_set(payload,'{status}','\"published\"') where id='example';set role anon",
    );
    assert.equal((await db.query("select * from cja_records")).rows.length, 1);
    await db.exec(
      "set role authenticated;update cja_records set slug='new',payload=jsonb_set(payload,'{slug}','\"new\"') where id='example';set role anon",
    );
    assert.equal(
      (await db.query("select * from cja_redirects")).rows[0].slug,
      "first",
    );
    await db.exec(
      "set role authenticated;update cja_records set status='archived',payload=jsonb_set(payload,'{status}','\"archived\"') where id='example';set role anon",
    );
    assert.equal((await db.query("select * from cja_records")).rows.length, 0);
    assert.equal(
      (await db.query("select * from cja_redirects")).rows.length,
      0,
    );
    await assert.rejects(db.query("select * from cja_enquiries"));
    assert.equal(
      (await db.query("select * from storage.objects")).rows.length,
      0,
    );
    await db.exec("reset role");
    assert.ok((await db.query("select * from cja_revisions")).rows.length >= 3);
    for (let i = 0; i < 7; i++)
      assert.equal(
        (await db.query("select cja_allow('integration-test') as allowed"))
          .rows[0].allowed,
        i < 6,
      );
  } finally {
    await db.close();
  }
});
