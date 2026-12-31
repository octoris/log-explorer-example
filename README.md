# Log explorer

Search and export large web server logs. It is made with [Octoris](https://octoris.dusty.codes), to see how it does with a lot of data.

> [!NOTE]
> This is still being built. For now you can import logs, searching and exporting them comes next

## Running it

You need Node.js 24 or newer:

```sh
npm install
npm start
```

## Making logs

There is no need for real logs, this makes a file with a million fake requests:

```sh
npm run make-logs -- 1000000
```

You can find it in `data`. The same number always gives the same file, so you can compare two runs with each other.

## Importing

Open the app and pick a file, or send it with `curl`:

```sh
curl -T data/access-1000000.log http://localhost:3000/logs
```

It reads the "combined" and "common" formats, which nginx and Apache use. Lines in another format are skipped, and it shows how many there were.

The file goes into the database piece by piece, so it can be larger than your memory. When an import stops halfway, everything before that is kept. Importing the same file twice adds its requests twice, delete `data/logs.db` to start over.
