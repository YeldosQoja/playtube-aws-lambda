import {
  MediaConvertClient,
  CreateJobCommand,
} from "@aws-sdk/client-mediaconvert";
import { configDotenv } from "dotenv";
import mediaConvertJobSettings from "./media-convert-job.mjs";

configDotenv();

const role = process.env["MEDIA_CONVERT_IAM_ROLE"];
const region = process.env["MEDIA_CONVERT_REGION"];

const mediaConvertClient = new MediaConvertClient({
  region,
});

export const handler = async (event) => {
  try {
    const bucket = event.Records[0].s3.bucket.name;
    const input = decodeURIComponent(
      event.Records[0].s3.object.key.replace(/\+/g, " "),
    );
    const [folder, username, kind, title] = input.split("/");
    const destination = `outputs/${username}/${title}/output`;

    if (mediaConvertJobSettings === undefined) {
      throw new Error("Couldn't access transcoding job configs!");
    }

    const settings = JSON.parse(mediaConvertJobSettings);
    settings.Inputs[0].FileInput = `s3://${bucket}/${input}`;
    settings.OutputGroups[0].OutputGroupSettings.HlsGroupSettings.Destination = `s3://${bucket}/${destination}`;

    const jobCommand = new CreateJobCommand({
      Role: role,
      Settings: settings,
    });

    const response = await mediaConvertClient.send(jobCommand);

    console.log("media convert job response", response);

    return response;
  } catch (error) {
    console.error(error);
    return error;
  }
};
