// Lets Node load the project's TypeScript, whose imports have no file extension.
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent('export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith("."))return n(s+".ts",c);throw e}}'));
