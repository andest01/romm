# Move RomM from MariaDB to PostgreSQL

This copies your RomM database into PostgreSQL and checks every copied row. Your MariaDB database is only read, so you can go back to it.

This tool never writes your passwords or logins to a file.

**Status: prototype.** No released RomM includes it yet, so you need a checkout of this branch.

![The move in five steps: back up, doctor, check, run, switch. Only run writes, and only to PostgreSQL.](pictures/journey.svg)

## Start here

From a checkout of RomM:

```sh
scripts/romm-migrate interactive
```

It asks for both databases, one field at a time, checks them, and asks again before it copies.

With no command, the tool introduces itself and then runs `doctor`, which says what works, what does not and what to do next, and changes nothing. Scripts and agents can run `scripts/romm-migrate --json` to get only `ready`, `next` and `checks`.

| Command       | What it does                                        |
| ------------- | --------------------------------------------------- |
| `interactive` | Asks questions and walks you through the move       |
| `doctor`      | Says where you are and what to do next              |
| `check`       | Looks for problems in the old database, writes none |
| `run`         | Creates the tables, copies and verifies             |
| `verify`      | Compares both databases again                       |
| `help`        | Shows the options and examples of a command         |

There is no administration page yet.

`run` asks before it copies. Add `--yes` when nothing can answer, such as in a script.

Run `verify` before you start RomM on PostgreSQL. Afterwards the two databases differ because RomM is in use.

The exit code is `0` on success, `1` when something is not ready or the move failed, and `2` for a missing or wrong setting.

## What moves

| Moves                                                        | Stays where it is                              |
| ------------------------------------------------------------ | ---------------------------------------------- |
| Users, games, platforms, collections, saves and play history | ROM files, covers, save files and `config.yml` |

Keep the same volumes. Only the database changes.

You need this tool once. The new database is one you create, empty. The old one is only read, so deleting it later is your choice. After RomM runs on PostgreSQL, you are done with the tool.

## Before you start

1. Back up your MariaDB database.
2. Start the RomM version you are moving with **once on MariaDB**, so your database has the current layout.
3. Stop anything that writes to it. Changes made during the move are not copied.
4. Create an **empty** PostgreSQL database. If you have already run RomM's setup on it, the move refuses to overwrite it.

## The settings

![Where each database comes from. Old: --from, then MIGRATE_FROM_DB_*, then DB_*. New: --to, then DB_* pointing at PostgreSQL.](pictures/settings.svg)

Most people set nothing new: RomM's `DB_*` settings already name the old database, and `--to <url>` names the new one. If a URL has no password, you are asked for it. `scripts/romm-migrate help settings` matches the settings to the fields of a database tool.

To copy from a database other than the one in `DB_*`, give `--from <url>` or these settings:

| Setting                  | Value                | Default   |
| ------------------------ | -------------------- | --------- |
| `MIGRATE_FROM_DB_HOST`   | your MariaDB server  | required  |
| `MIGRATE_FROM_DB_USER`   | its user             | required  |
| `MIGRATE_FROM_DB_PASSWD` | its password         | required  |
| `MIGRATE_FROM_DB_NAME`   | the old database     | `romm`    |
| `MIGRATE_FROM_DB_PORT`   | its port             | `3306`    |
| `MIGRATE_FROM_DB_DRIVER` | `mariadb` or `mysql` | `mariadb` |

## Add PostgreSQL with Docker Compose

Keep your MariaDB service and add this one. The port lets a checkout on the same machine reach it:

```yaml
services:
  romm-postgres:
    image: postgres:19-alpine
    environment:
      - POSTGRES_DB=romm
      - POSTGRES_USER=romm
      - POSTGRES_PASSWORD=change-me
    ports:
      - "127.0.0.1:5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql

volumes:
  postgres_data:
```

Running the copy inside the RomM container, or when it starts, is not built on this branch.

Unraid has not been tried. The TrueNAS catalog app already uses PostgreSQL, so it has nothing to move.

## After it finishes

Wait for `Migration complete and verified`. Point RomM's settings at PostgreSQL, start RomM and sign in:

| Setting          | Value                  |
| ---------------- | ---------------------- |
| `ROMM_DB_DRIVER` | `postgresql`           |
| `DB_HOST`        | your PostgreSQL server |
| `DB_PORT`        | `5432`                 |
| `DB_NAME`        | the new database       |
| `DB_USER`        | its user               |
| `DB_PASSWD`      | its password           |

Keep MariaDB until you are satisfied.

## Going back

Restore your old `ROMM_DB_DRIVER` and `DB_*` settings. MariaDB is as you left it. Anything you did on PostgreSQL stays there.

## How long it takes

A test library of 20,000 games (182,178 rows) took about one minute, with both databases on one desktop machine. Games copy far more slowly than other rows, about 1,000 per second there, so a large library takes several minutes. Larger libraries have not been timed.

Stopping it part way is safe, but the next run starts the copy from the beginning.

## When it stops

The output says why. PostgreSQL keeps no partly copied data.

| The output says                | What to do                                                        |
| ------------------------------ | ----------------------------------------------------------------- |
| `migrations behind`            | Back up, start this RomM version once on MariaDB, then move       |
| `does not know`                | Move with the newer RomM version that made the database           |
| `table is missing`             | The database is damaged or edited by hand; restore a backup       |
| `holds no RomM database`       | Check `MIGRATE_FROM_DB_NAME` and `MIGRATE_FROM_DB_HOST`           |
| `already holds users or games` | Use an empty PostgreSQL database                                  |
| `NUL characters`               | Set `MIGRATE_STRIP_NUL=true` to remove them in the copy           |
| `values too long`              | Shorten the listed values in MariaDB                              |
| `rows point at nothing`        | Delete or repair the listed rows in MariaDB                       |
| `columns RomM does not know`   | Something else added them; move or drop them first                |
| `differs at`                   | A bug in the move. Report the line, and stay on MariaDB meanwhile |

## From PostgreSQL back to MariaDB

The same tool copies the other way. Point `ROMM_DB_DRIVER` and `DB_*` at an empty MariaDB database, set `MIGRATE_FROM_DB_DRIVER=postgresql`, and point the other `MIGRATE_FROM_DB_*` settings at PostgreSQL.

Differences from the move to PostgreSQL:

- It is slower. The 20,000-game test library copied in 71 s, against 26 s the other way.
- MariaDB keeps times to the whole second, so fractions of a second are dropped.
- MariaDB treats `Boss` and `boss` as the same name. The check lists any clash before writing.
- A plain text field holds at most 65,535 bytes. The check lists longer values before writing.
- The completion marker is written just after the copy is saved. If the process dies in between, the next run refuses the database: empty it and run again.

## How it works

![What run does: RomM builds empty tables, then checks, copies and verifies in one transaction. A failure keeps no rows and leaves MariaDB unchanged.](pictures/run.svg)

1. **Schema:** RomM's own migrations create the PostgreSQL tables.
2. **Check:** it reads every row and reports problems before writing.
3. **Copy:** it reads from one consistent snapshot of MariaDB, keeps every ID, and sets PostgreSQL's ID counters to follow on.
4. **Verify:** it compares row counts and contents, table by table.

Copy and verify share one PostgreSQL transaction, so a failure leaves nothing behind. Columns that each database calculates for itself, such as average rating, are recalculated by PostgreSQL and are not compared.
