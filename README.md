# Log explorer

Search and export large web server logs. It is made with [Octoris](https://octoris.dusty.codes), to see how it does with a lot of data.

> [!NOTE]
> This is still being built. For now it has the database, a home page and a script that makes logs to test with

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
